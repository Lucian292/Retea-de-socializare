"use client";

import Image from "next/image";
import { useEffect, useMemo } from "react";

interface MediaUploaderProps {
  files: File[];
  onChange: (files: File[]) => void;
  accept?: string;
  multiple?: boolean;
}

export function MediaUploader({ files, onChange, accept = "image/*,video/*", multiple = true }: MediaUploaderProps) {
  const previews = useMemo(
    () => files.map((file) => ({ file, url: URL.createObjectURL(file), isImage: file.type.startsWith("image/") })),
    [files],
  );

  useEffect(() => {
    return () => {
      previews.forEach((preview) => URL.revokeObjectURL(preview.url));
    };
  }, [previews]);

  return (
    <div className="space-y-3">
      <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-[var(--border)] bg-white px-3 py-2 text-sm text-[var(--foreground)] transition hover:bg-[var(--panel)]">
        Upload media
        <input
          type="file"
          className="hidden"
          accept={accept}
          multiple={multiple}
          onChange={(event) => onChange(Array.from(event.target.files || []))}
        />
      </label>

      {previews.length > 0 ? (
        <div className="grid grid-cols-2 gap-2 md:grid-cols-3">
          {previews.map((item) => (
            <div key={`${item.file.name}_${item.file.lastModified}`} className="overflow-hidden rounded-lg border border-[var(--border)] bg-white">
              {item.isImage ? (
                <Image src={item.url} alt={item.file.name} width={300} height={180} className="h-28 w-full object-cover" />
              ) : (
                <div className="grid h-28 place-items-center text-xs text-[var(--muted-foreground)]">{item.file.name}</div>
              )}
            </div>
          ))}
        </div>
      ) : null}
    </div>
  );
}
