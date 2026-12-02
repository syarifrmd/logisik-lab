import { InteractiveSegmenter } from '@mediapipe/tasks-vision';
import wasmLoaderPath from '@mediapipe/tasks-vision/vision_wasm_internal.js?url';
import wasmBinaryPath from '@mediapipe/tasks-vision/vision_wasm_internal.wasm?url';

// MagicTouch V2 int8/1. Pin the model revision independently of the SDK.
const modelUrl =
    'https://huggingface.co/litert-community/MediaPipe-InteractiveSegmenter-MagicTouch/resolve/61de3ef0dcf18e1ad21636bb206439dff5cf516d/interactive_segmentation.task';
const positiveBrush = 1;

export async function segmentProductPhoto(
    image: HTMLCanvasElement,
    point: { x: number; y: number },
    signal: AbortSignal,
): Promise<Float32Array> {
    const downloadSignal = AbortSignal.any([
        signal,
        AbortSignal.timeout(90_000),
    ]);
    const response = await fetch(modelUrl, { signal: downloadSignal });
    if (!response.ok) throw new Error('Could not download MagicTouch.');
    const buffer = await response.arrayBuffer();
    signal.throwIfAborted();
    const segmenter = await InteractiveSegmenter.createFromModelBuffer(
        { wasmLoaderPath, wasmBinaryPath },
        new Uint8Array(buffer),
    );

    try {
        signal.throwIfAborted();
        segmenter.setImage(image);
        const mask = segmenter.segment([
            {
                brushMode: positiveBrush,
                point: [point],
                isCompleted: true,
            },
        ]);
        try {
            if (mask.width !== image.width || mask.height !== image.height) {
                throw new Error('Unexpected MagicTouch mask dimensions.');
            }
            return mask.getAsFloat32Array().slice();
        } finally {
            mask.close();
        }
    } finally {
        segmenter.close();
    }
}
