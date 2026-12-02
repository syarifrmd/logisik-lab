import { InteractiveSegmenter } from '@mediapipe/tasks-vision';
import wasmLoaderPath from '@mediapipe/tasks-vision/vision_wasm_module_internal.js?url';
import wasmBinaryPath from '@mediapipe/tasks-vision/vision_wasm_module_internal.wasm?url';

// MagicTouch V2 int8/1. Pin the storage generation independently of the SDK.
const modelUrl =
    'https://storage.googleapis.com/mediapipe-models/interactive_segmenter_v2/magic_touch/int8/1/interactive_segmentation.task?generation=1781216247171888';
const positiveBrush = 1;

async function openSegmenter(): Promise<InteractiveSegmenter> {
    const response = await fetch(modelUrl, {
        signal: AbortSignal.timeout(90_000),
    });
    if (!response.ok) throw new Error('Could not download MagicTouch.');
    return InteractiveSegmenter.createFromOptions(
        { wasmLoaderPath, wasmBinaryPath },
        {
            baseOptions: {
                modelAssetBuffer: new Uint8Array(await response.arrayBuffer()),
                delegate: 'CPU',
            },
        },
    );
}

const ready = openSegmenter().catch(() => null);
self.onmessage = async ({
    data: { image, point },
}: MessageEvent<{ image: ImageBitmap; point: { x: number; y: number } }>) => {
    const segmenter = await ready;
    try {
        if (!segmenter) throw new Error('Could not start MagicTouch.');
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
            const values = mask.getAsFloat32Array().slice();
            self.postMessage(values, { transfer: [values.buffer] });
        } finally {
            mask.close();
        }
    } catch {
        self.postMessage(null);
    } finally {
        image.close();
        segmenter?.close();
    }
};
