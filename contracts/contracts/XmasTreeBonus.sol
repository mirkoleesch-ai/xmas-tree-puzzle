// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import "@openzeppelin/contracts/token/ERC721/extensions/ERC721Enumerable.sol";
import "@openzeppelin/contracts/access/Ownable.sol";
import "@openzeppelin/contracts/utils/Strings.sol";

/**
 * @title XmasTreeBonus ("XMAS26 Cyber Neon-Nikolaus & Golden Cyber-Angel")
 * @notice Strictly limited 20-edition bonus collectible ERC-721 on Base:
 *         - Token #1..#10  : Cyber Neon-Nikolaus (Free Early-Bird Airdrop for XMAS26 pieces #4..#13)
 *         - Token #11..#20 : Golden Cyber-Angel  (Free Finale Trophy Airdrop for XMAS26 pieces #491..#500)
 *         Not publicly mintable (only Owner or revocable authorizedAirdropper can airdrop).
 */
contract XmasTreeBonus is ERC721Enumerable, Ownable {
    using Strings for uint256;

    uint256 public constant MAX_BONUS_SUPPLY = 20;

    string private _bonusBaseURI;
    address public authorizedAirdropper;

    event BonusAirdropped(
        address indexed recipient,
        uint256 indexed bonusTokenId,
        uint256 indexed linkedTreePieceId
    );
    event AirdropperUpdated(address indexed newAirdropper);
    event BonusBaseURIUpdated(string newBaseURI);

    error UnauthorizedAirdropper();
    error InvalidBonusTokenId(uint256 bonusTokenId);
    error InvalidTreePieceForBonus(uint256 treePieceId);
    error BonusAlreadyAirdropped(uint256 bonusTokenId);
    error ZeroRecipient();

    modifier onlyOwnerOrAirdropper() {
        if (msg.sender != owner() && msg.sender != authorizedAirdropper) {
            revert UnauthorizedAirdropper();
        }
        _;
    }

    constructor(
        string memory initialBaseURI,
        address initialOwner,
        address initialAirdropper
    ) ERC721("XmasTreeBonus", "XMAS26B") Ownable(initialOwner) {
        _bonusBaseURI = initialBaseURI;
        authorizedAirdropper = initialAirdropper;
    }

    /**
     * @notice Maps an eligible XMAS26 tree piece ID to its deterministic bonus token ID:
     *         Tree #4..#13   -> Bonus #1..#10  (Cyber Neon-Nikolaus)
     *         Tree #491..#500 -> Bonus #11..#20 (Golden Cyber-Angel)
     */
    function bonusIdForTreePiece(uint256 treePieceId) public pure returns (uint256) {
        if (treePieceId >= 4 && treePieceId <= 13) {
            return treePieceId - 3; // 1..10
        }
        if (treePieceId >= 491 && treePieceId <= 500) {
            return (treePieceId - 490) + 10; // 11..20
        }
        revert InvalidTreePieceForBonus(treePieceId);
    }

    /**
     * @notice Airdrops the exact Cyber Neon-Nikolaus (#1..#10) or Golden Cyber-Angel (#11..#20)
     *         corresponding to an eligible XMAS26 tree piece (#4..#13 or #491..#500).
     */
    function airdropForTreePiece(address recipient, uint256 treePieceId) external onlyOwnerOrAirdropper {
        if (recipient == address(0)) revert ZeroRecipient();
        uint256 bonusId = bonusIdForTreePiece(treePieceId);
        if (_ownerOf(bonusId) != address(0)) revert BonusAlreadyAirdropped(bonusId);

        _safeMint(recipient, bonusId);
        emit BonusAirdropped(recipient, bonusId, treePieceId);
    }

    /**
     * @notice Direct owner/airdropper mint for a specific bonus tokenId (1..20).
     */
    function airdropBonus(address recipient, uint256 bonusId) external onlyOwnerOrAirdropper {
        if (recipient == address(0)) revert ZeroRecipient();
        if (bonusId < 1 || bonusId > MAX_BONUS_SUPPLY) revert InvalidBonusTokenId(bonusId);
        if (_ownerOf(bonusId) != address(0)) revert BonusAlreadyAirdropped(bonusId);

        uint256 linkedTreeId = bonusId <= 10 ? bonusId + 3 : 490 + (bonusId - 10);
        _safeMint(recipient, bonusId);
        emit BonusAirdropped(recipient, bonusId, linkedTreeId);
    }

    /**
     * @notice Owner can update or revoke (set to address(0)) the automated airdropper wallet.
     */
    function setAuthorizedAirdropper(address newAirdropper) external onlyOwner {
        authorizedAirdropper = newAirdropper;
        emit AirdropperUpdated(newAirdropper);
    }

    function setBonusBaseURI(string calldata newBaseURI) external onlyOwner {
        _bonusBaseURI = newBaseURI;
        emit BonusBaseURIUpdated(newBaseURI);
    }

    function tokenURI(uint256 tokenId) public view override returns (string memory) {
        _requireOwned(tokenId);
        if (bytes(_bonusBaseURI).length == 0) return "";
        return string.concat(_bonusBaseURI, tokenId.toString());
    }
}
