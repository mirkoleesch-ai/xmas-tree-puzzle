import Foundation
import AVFoundation

guard CommandLine.arguments.count >= 4 else {
    fputs("Usage: muxPromoAudio <input_video.mp4> <input_audio.wav> <output.mp4>\n", stderr)
    exit(1)
}

let videoURL = URL(fileURLWithPath: CommandLine.arguments[1])
let audioURL = URL(fileURLWithPath: CommandLine.arguments[2])
let outputURL = URL(fileURLWithPath: CommandLine.arguments[3])

let fm = FileManager.default
if fm.fileExists(atPath: outputURL.path) {
    try fm.removeItem(at: outputURL)
}

let composition = AVMutableComposition()
let videoAsset = AVURLAsset(url: videoURL)
let audioAsset = AVURLAsset(url: audioURL)

let sema = DispatchSemaphore(value: 0)
var exportError: Error?

Task {
    do {
        let videoTracks = try await videoAsset.loadTracks(withMediaType: .video)
        let audioTracks = try await audioAsset.loadTracks(withMediaType: .audio)
        guard let vTrack = videoTracks.first, let aTrack = audioTracks.first else {
            throw NSError(domain: "MuxError", code: 1, userInfo: [NSLocalizedDescriptionKey: "Missing video or audio track"])
        }
        let vDur = try await videoAsset.load(.duration)
        let aDur = try await audioAsset.load(.duration)
        let finalDur = CMTimeMinimum(vDur, aDur)

        guard let compVideo = composition.addMutableTrack(withMediaType: .video, preferredTrackID: kCMPersistentTrackID_Invalid),
              let compAudio = composition.addMutableTrack(withMediaType: .audio, preferredTrackID: kCMPersistentTrackID_Invalid) else {
            throw NSError(domain: "MuxError", code: 2, userInfo: [NSLocalizedDescriptionKey: "Failed creating composition tracks"])
        }

        try compVideo.insertTimeRange(CMTimeRange(start: .zero, duration: finalDur), of: vTrack, at: .zero)
        try compAudio.insertTimeRange(CMTimeRange(start: .zero, duration: finalDur), of: aTrack, at: .zero)

        guard let exporter = AVAssetExportSession(asset: composition, presetName: AVAssetExportPresetHighestQuality) else {
            throw NSError(domain: "MuxError", code: 3, userInfo: [NSLocalizedDescriptionKey: "Failed creating AVAssetExportSession"])
        }
        exporter.outputURL = outputURL
        exporter.outputFileType = .mp4
        exporter.shouldOptimizeForNetworkUse = true

        await exporter.export()
        if exporter.status != .completed {
            throw exporter.error ?? NSError(domain: "MuxError", code: 4, userInfo: [NSLocalizedDescriptionKey: "Export failed with status \(exporter.status.rawValue)"])
        }
        print("MUX_OK=\(outputURL.path) duration=\(CMTimeGetSeconds(finalDur))s")
    } catch {
        exportError = error
    }
    sema.signal()
}

sema.wait()
if let err = exportError {
    fputs("ERROR: \(err)\n", stderr)
    exit(1)
}
