// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import "@openzeppelin/contracts/token/ERC721/extensions/ERC721Enumerable.sol";
import "@openzeppelin/contracts/access/Ownable.sol";
import "@openzeppelin/contracts/utils/ReentrancyGuard.sol";
import "@openzeppelin/contracts/utils/Strings.sol";

/**
 * @title XmasTreePuzzle ("The Growing Christmas Tree")
 * @notice 500 unique ERC-721 collectible Christmas puzzle pieces on Base with
 *         one-way linear dynamic pricing. Pure collectible primary sale:
 *         no buyback, no liquidity pool, and 100% of proceeds go exclusively to the owner.
 */
contract XmasTreePuzzle is ERC721Enumerable, Ownable, ReentrancyGuard {
    using Strings for uint256;

    uint256 public constant MAX_SUPPLY = 500;
    uint256 public constant BASE_PRICE = 0.0005 ether;
    uint256 public constant PRICE_STEP = 0.00005 ether;

    /// @notice 24 Dec 2026, 18:00:00 UTC — automatic reveal unlock timestamp.
    uint256 public constant REVEAL_TIMESTAMP = 1798131600;

    bool public revealed;
    string private _preRevealBaseURI;
    string private _revealedBaseURI;

    event PieceMinted(
        address indexed minter,
        uint256 indexed tokenId,
        uint256 pricePaid,
        uint256 newTotalSupply
    );
    event TreeRevealed(address indexed triggeredBy, uint256 timestamp);
    event BaseURIsUpdated(string preRevealBaseURI, string revealedBaseURI);
    event FundsWithdrawn(address indexed recipient, uint256 amount);

    error MaxSupplyReached();
    error InsufficientPayment(uint256 required, uint256 provided);
    error RefundFailed();
    error AlreadyRevealed();
    error RevealNotAvailableYet(uint256 currentTimestamp, uint256 revealTimestamp);
    error NothingToWithdraw();
    error WithdrawFailed();

    /**
     * @param initialPreRevealBaseURI Base URI for individual puzzle pieces (e.g. "ipfs://<CID>/").
     * @param initialRevealedBaseURI  Base URI or single JSON URI used after the Christmas Eve reveal.
     * @param initialOwner            Owner wallet receiving all mint proceeds.
     */
    constructor(
        string memory initialPreRevealBaseURI,
        string memory initialRevealedBaseURI,
        address initialOwner
    ) ERC721("XmasTreePuzzle", "XMAS26") Ownable(initialOwner) {
        _preRevealBaseURI = initialPreRevealBaseURI;
        _revealedBaseURI = initialRevealedBaseURI;
    }

    /**
     * @notice One-way linear dynamic price for the next puzzle piece.
     * @return Current mint price in wei: BASE_PRICE + (totalSupply() * PRICE_STEP).
     */
    function getCurrentPrice() public view returns (uint256) {
        return BASE_PRICE + (totalSupply() * PRICE_STEP);
    }

    /**
     * @notice Returns true once the owner triggered revealTree() OR block.timestamp >= REVEAL_TIMESTAMP.
     */
    function isRevealed() public view returns (bool) {
        return revealed || block.timestamp >= REVEAL_TIMESTAMP;
    }

    /**
     * @notice Mints the next unique puzzle piece (tokenId 1..500) and refunds any overpayment.
     */
    function mintPiece() external payable nonReentrant {
        uint256 currentSupply = totalSupply();
        if (currentSupply >= MAX_SUPPLY) revert MaxSupplyReached();

        uint256 price = BASE_PRICE + (currentSupply * PRICE_STEP);
        if (msg.value < price) revert InsufficientPayment(price, msg.value);

        uint256 tokenId = currentSupply + 1;
        _safeMint(msg.sender, tokenId);

        uint256 excess = msg.value - price;
        if (excess > 0) {
            (bool refunded, ) = payable(msg.sender).call{value: excess}("");
            if (!refunded) revert RefundFailed();
        }

        emit PieceMinted(msg.sender, tokenId, price, tokenId);
    }

    /**
     * @notice Switches metadata permanently to the final revealed Christmas Tree URI.
     *         Callable by the owner at any time, or by anyone starting at REVEAL_TIMESTAMP
     *         (24 Dec 2026 18:00:00 UTC).
     */
    function revealTree() external {
        if (revealed) revert AlreadyRevealed();
        if (msg.sender != owner() && block.timestamp < REVEAL_TIMESTAMP) {
            revert RevealNotAvailableYet(block.timestamp, REVEAL_TIMESTAMP);
        }

        revealed = true;
        emit TreeRevealed(msg.sender, block.timestamp);
    }

    /**
     * @notice Allows the owner to update pre-reveal and revealed metadata URIs.
     */
    function setBaseURIs(
        string calldata newPreRevealBaseURI,
        string calldata newRevealedBaseURI
    ) external onlyOwner {
        _preRevealBaseURI = newPreRevealBaseURI;
        _revealedBaseURI = newRevealedBaseURI;
        emit BaseURIsUpdated(newPreRevealBaseURI, newRevealedBaseURI);
    }

    /**
     * @notice Sends the full contract ETH balance exclusively to the owner wallet.
     */
    function withdraw() external onlyOwner nonReentrant {
        uint256 balance = address(this).balance;
        if (balance == 0) revert NothingToWithdraw();

        address recipient = owner();
        (bool sent, ) = payable(recipient).call{value: balance}("");
        if (!sent) revert WithdrawFailed();

        emit FundsWithdrawn(recipient, balance);
    }

    /**
     * @notice Returns pre-reveal piece metadata (`<preRevealBaseURI><tokenId>`, e.g. `ipfs://<CID>/1`)
     *         following OpenZeppelin's standard extensionless convention, or the revealed tree URI
     *         once isRevealed() is true.
     *         If `_revealedBaseURI` ends with `/`, `<tokenId>` is appended; otherwise the single
     *         revealed metadata URI (e.g. `ipfs://<REVEAL_JSON_CID>` or `.../reveal.json`) is returned as-is.
     */
    function tokenURI(uint256 tokenId) public view override returns (string memory) {
        _requireOwned(tokenId);

        if (isRevealed()) {
            if (bytes(_revealedBaseURI).length == 0) return "";
            if (_endsWithSlash(_revealedBaseURI)) {
                return string.concat(_revealedBaseURI, tokenId.toString());
            }
            return _revealedBaseURI;
        }

        if (bytes(_preRevealBaseURI).length == 0) return "";
        return string.concat(_preRevealBaseURI, tokenId.toString());
    }

    function _endsWithSlash(string memory uri) private pure returns (bool) {
        bytes memory b = bytes(uri);
        return b.length > 0 && b[b.length - 1] == "/";
    }
}
