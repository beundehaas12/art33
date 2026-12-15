import type { Photo } from "@/lib/photography";

type ArtworkProps = {
  photo: Photo;
  alt: string;
  preview?: boolean;
  priority?: boolean;
};

export function Artwork({ photo, alt, preview = false, priority = false }: ArtworkProps) {
  const sample = photo.sampleFrame;
  const source = preview ? photo.preview : photo.image;
  const loading = priority ? "eager" : "lazy";
  const fetchPriority = priority ? "high" : "auto";

  return (
    <div className={`artwork${photo.sampleCrop ? " sample-" + photo.sampleCrop : ""}`}>
      {sample ? (
        <div className="sample-stage">
          <div className="sample-shadow">
            <div className="sample-print" style={{ clipPath: "inset(" + sample.outer + ")" }}>
              <img src={"/images/frame-" + sample.asset + (preview ? "-preview" : "") + ".webp"}
                alt={alt} loading={loading} fetchPriority={fetchPriority} draggable={false} />
              {sample.opening && <div className="sample-insert" style={{ inset: sample.opening }}>
                <img src={source} alt="" loading={loading} fetchPriority={fetchPriority} draggable={false} />
              </div>}
            </div>
          </div>
        </div>
      ) : (
        <img src={source} alt={alt} width={photo.width} height={photo.height}
          loading={loading} fetchPriority={fetchPriority} draggable={false} />
      )}
    </div>
  );
}
