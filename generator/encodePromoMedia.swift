import Foundation
import AVFoundation
import CoreGraphics
import ImageIO
import UniformTypeIdentifiers

guard CommandLine.arguments.count >= 4 else {
    fputs("Usage: encodePromoMedia <framesDir> <outMp4> <outGif> [fps]\n", stderr)
    exit(1)
}

let framesDir = CommandLine.arguments[1]
let outMp4Path = CommandLine.arguments[2]
let outGifPath = CommandLine.arguments[3]
let fps: Int32 = CommandLine.arguments.count >= 5 ? (Int32(CommandLine.arguments[4]) ?? 12) : 12

let fm = FileManager.default
let files = try fm.contentsOfDirectory(atPath: framesDir)
    .filter { $0.hasSuffix(".png") }
    .sorted()

guard !files.isEmpty else {
    fputs("No PNG frames found in \(framesDir)\n", stderr)
    exit(1)
}

func loadCGImage(_ path: String) -> CGImage? {
    guard let src = CGImageSourceCreateWithURL(URL(fileURLWithPath: path) as CFURL, nil) else { return nil }
    return CGImageSourceCreateImageAtIndex(src, 0, nil)
}

guard let firstImg = loadCGImage("\(framesDir)/\(files[0])") else {
    fputs("Failed to read first frame\n", stderr)
    exit(1)
}

let width = firstImg.width
let height = firstImg.height

// 1. Encode HD H.264 MP4 via AVAssetWriter
let mp4Url = URL(fileURLWithPath: outMp4Path)
if fm.fileExists(atPath: outMp4Path) { try fm.removeItem(at: mp4Url) }

let writer = try AVAssetWriter(outputURL: mp4Url, fileType: .mp4)
let videoSettings: [String: Any] = [
    AVVideoCodecKey: AVVideoCodecType.h264,
    AVVideoWidthKey: width,
    AVVideoHeightKey: height,
    AVVideoCompressionPropertiesKey: [
        AVVideoAverageBitRateKey: 6_500_000,
        AVVideoProfileLevelKey: AVVideoProfileLevelH264HighAutoLevel,
        AVVideoMaxKeyFrameIntervalKey: Int(fps),
    ]
]
let input = AVAssetWriterInput(mediaType: .video, outputSettings: videoSettings)
input.expectsMediaDataInRealTime = false

let pixelAttrs: [String: Any] = [
    kCVPixelBufferPixelFormatTypeKey as String: Int(kCVPixelFormatType_32ARGB),
    kCVPixelBufferWidthKey as String: width,
    kCVPixelBufferHeightKey as String: height,
]
let adaptor = AVAssetWriterInputPixelBufferAdaptor(assetWriterInput: input, sourcePixelBufferAttributes: pixelAttrs)
writer.add(input)
writer.startWriting()
writer.startSession(atSourceTime: .zero)

let colorSpace = CGColorSpaceCreateDeviceRGB()

// Also prepare animated GIF destination (540x540 every 2nd frame for compact <6MB Discord/X GIF)
let gifUrl = URL(fileURLWithPath: outGifPath)
if fm.fileExists(atPath: outGifPath) { try fm.removeItem(at: gifUrl) }
let gifStep = 2
let gifFrameCount = (files.count + gifStep - 1) / gifStep
let gifDest = CGImageDestinationCreateWithURL(gifUrl as CFURL, UTType.gif.identifier as CFString, gifFrameCount, nil)
let gifFileProps: [String: Any] = [
    kCGImagePropertyGIFDictionary as String: [
        kCGImagePropertyGIFLoopCount as String: 0
    ]
]
if let dest = gifDest {
    CGImageDestinationSetProperties(dest, gifFileProps as CFDictionary)
}
let gifDelay = Double(gifStep) / Double(fps)
let gifFrameProps: [String: Any] = [
    kCGImagePropertyGIFDictionary as String: [
        kCGImagePropertyGIFDelayTime as String: gifDelay,
        kCGImagePropertyGIFUnclampedDelayTime as String: gifDelay,
    ]
]

func resizeImage(_ img: CGImage, to w: Int, _ h: Int) -> CGImage? {
    guard let ctx = CGContext(
        data: nil, width: w, height: h, bitsPerComponent: 8, bytesPerRow: 0,
        space: colorSpace, bitmapInfo: CGImageAlphaInfo.premultipliedFirst.rawValue
    ) else { return nil }
    ctx.interpolationQuality = .high
    ctx.draw(img, in: CGRect(x: 0, y: 0, width: w, height: h))
    return ctx.makeImage()
}

for (idx, file) in files.enumerated() {
    while !input.isReadyForMoreMediaData {
        Thread.sleep(forTimeInterval: 0.005)
    }
    guard let cgImg = loadCGImage("\(framesDir)/\(file)") else { continue }
    var pb: CVPixelBuffer?
    CVPixelBufferPoolCreatePixelBuffer(nil, adaptor.pixelBufferPool!, &pb)
    guard let pixelBuffer = pb else { continue }
    CVPixelBufferLockBaseAddress(pixelBuffer, [])
    if let ctx = CGContext(
        data: CVPixelBufferGetBaseAddress(pixelBuffer),
        width: width,
        height: height,
        bitsPerComponent: 8,
        bytesPerRow: CVPixelBufferGetBytesPerRow(pixelBuffer),
        space: colorSpace,
        bitmapInfo: CGImageAlphaInfo.noneSkipFirst.rawValue
    ) {
        ctx.draw(cgImg, in: CGRect(x: 0, y: 0, width: width, height: height))
    }
    CVPixelBufferUnlockBaseAddress(pixelBuffer, [])

    let pts = CMTime(value: CMTimeValue(idx), timescale: fps)
    adaptor.append(pixelBuffer, withPresentationTime: pts)

    if idx % gifStep == 0, let dest = gifDest, let small = resizeImage(cgImg, to: 540, 540) {
        CGImageDestinationAddImage(dest, small, gifFrameProps as CFDictionary)
    }
}

input.markAsFinished()
let sema = DispatchSemaphore(value: 0)
writer.finishWriting {
    sema.signal()
}
sema.wait()

if writer.status != .completed {
    fputs("MP4 encode failed: \(writer.error?.localizedDescription ?? "unknown")\n", stderr)
    exit(1)
}

if let dest = gifDest {
    if !CGImageDestinationFinalize(dest) {
        fputs("GIF finalize warning\n", stderr)
    }
}

print("ENCODED_OK mp4=\(outMp4Path) gif=\(outGifPath) frames=\(files.count)")
