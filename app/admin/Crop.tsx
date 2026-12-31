"use client";
import { useEffect, useState } from "react";
export default function Crop({ file, accept, cancel, banner }) {
  const [canvas, bind] = useState<HTMLCanvasElement | null>(null);
  const [image, set] = useState<HTMLImageElement>();
  const [error, fail] = useState(false);
  const [zoom, scale] = useState(1),
    [x, left] = useState(50),
    [y, top] = useState(50);
  useEffect(() => {
    const img = new Image(),
      url = URL.createObjectURL(file);
    img.onload = () =>
      img.width * img.height > 40000000 ? fail(true) : set(img);
    img.onerror = () => fail(true);
    img.src = url;
    return () => {
      img.onerror = null;
      img.onload = null;
      URL.revokeObjectURL(url);
    };
  }, [file]);
  useEffect(() => {
    if (!image || !canvas) return;
    const c = canvas,
      ratio = Math.min(image.width / c.width, image.height / c.height) / zoom;
    const w = ratio * c.width,
      h = ratio * c.height;
    c.getContext("2d").clearRect(0, 0, c.width, c.height);
    c.getContext("2d").drawImage(
      image,
      ((image.width - w) * x) / 100,
      ((image.height - h) * y) / 100,
      w,
      h,
      0,
      0,
      c.width,
      c.height,
    );
  }, [image, x, y, zoom, canvas]);
  return (
    <DialogCrop onCancel={cancel}>
      {error ? (
        <p>Choose a readable image under 40 megapixels.</p>
      ) : (
        <>
          <canvas
            ref={bind}
            width={banner ? 1920 : 1200}
            height={banner ? 1080 : 800}
            style={{ width: "100%", maxHeight: "43vh", objectFit: "contain" }}
          />
          <label>
            Zoom
            <input
              type="range"
              min="1"
              max="4"
              step=".05"
              value={zoom}
              onChange={(e) => scale(+e.target.value)}
            />
          </label>
          <label>
            Horizontal position
            <input
              type="range"
              value={x}
              onChange={(e) => left(+e.target.value)}
            />
          </label>
          <label>
            Vertical position
            <input
              type="range"
              value={y}
              onChange={(e) => top(+e.target.value)}
            />
          </label>
          <footer>
            <button disabled={!image} onClick={() => accept(file)}>
              Use original
            </button>
            <button
              className="primary"
              disabled={!image}
              onClick={() =>
                canvas.toBlob(
                  (blob) =>
                    blob
                      ? accept(
                          new File(
                            [blob],
                            file.name.replace(/\.[^.]+$/, ".webp"),
                            { type: "image/webp" },
                          ),
                        )
                      : fail(true),
                  "image/webp",
                  0.9,
                )
              }
            >
              Use crop
            </button>
          </footer>
        </>
      )}
    </DialogCrop>
  );
}
import * as Dialog from "@radix-ui/react-dialog";
function DialogCrop({ children, onCancel }) {
  return (
    <Dialog.Root
      open
      onOpenChange={(v) => {
        if (!v) onCancel();
      }}
    >
      <Dialog.Portal>
        <Dialog.Overlay className="shade" style={{ zIndex: 10 }} />
        <Dialog.Content
          className="studio editor"
          style={{ zIndex: 11 }}
          aria-describedby={undefined}
        >
          <div className="line">
            <Dialog.Title>Preview photo</Dialog.Title>
            <Dialog.Close>Cancel</Dialog.Close>
          </div>
          {children}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
