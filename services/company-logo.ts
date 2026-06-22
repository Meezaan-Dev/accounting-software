"use client";

const MAX_FILE_BYTES = 8 * 1024 * 1024;
const MAX_DATA_URL_LENGTH = 240_000;
const MAX_WIDTH = 640;
const MAX_HEIGHT = 240;

function loadImage(file: File) {
    return new Promise<HTMLImageElement>((resolve, reject) => {
        const url = URL.createObjectURL(file);
        const image = new Image();
        image.onload = () => {
            URL.revokeObjectURL(url);
            resolve(image);
        };
        image.onerror = () => {
            URL.revokeObjectURL(url);
            reject(new Error("The selected logo could not be read."));
        };
        image.src = url;
    });
}

export async function prepareCompanyLogo(file: File) {
    if (!file.type.startsWith("image/")) {
        throw new Error("Please select a PNG, JPG, or WebP image.");
    }
    if (file.size > MAX_FILE_BYTES) {
        throw new Error("The logo must be smaller than 8 MB.");
    }

    const image = await loadImage(file);
    const scale = Math.min(
        1,
        MAX_WIDTH / image.naturalWidth,
        MAX_HEIGHT / image.naturalHeight
    );
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(image.naturalWidth * scale));
    canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));
    const context = canvas.getContext("2d");

    if (!context) {
        throw new Error("Your browser could not prepare this logo.");
    }

    context.drawImage(image, 0, 0, canvas.width, canvas.height);

    for (const quality of [0.86, 0.72, 0.58, 0.44]) {
        const dataUrl = canvas.toDataURL("image/webp", quality);
        if (dataUrl.length <= MAX_DATA_URL_LENGTH) return dataUrl;
    }

    throw new Error(
        "This logo is still too detailed after compression. Try a simpler or smaller image."
    );
}
