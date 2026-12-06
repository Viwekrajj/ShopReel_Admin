import { useEffect, useRef, useState } from 'react';
import { Loader2, Plus, Trash2, Video } from 'lucide-react';
import { extractVideoThumbnail, uploadVideo } from '@/api/uploads';
import { extractApiError } from '@/api/client';
import { cn } from '@/lib/cn';
import type { PieceVideo } from '@/api/types';

interface MultiVideoUploadProps {
  videos: PieceVideo[];
  onChange: (videos: PieceVideo[]) => void;
  maxCount?: number;
  disabled?: boolean;
}

interface UploadingTile {
  id: string;
  blobUrl: string;
  thumbnailUrl: string;
  progress: number;
  error: string | null;
  fileName: string;
}

export function MultiVideoUpload({
  videos,
  onChange,
  maxCount = 5,
  disabled,
}: MultiVideoUploadProps) {
  const [uploading, setUploading] = useState<UploadingTile[]>([]);
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragOver, setDragOver] = useState(false);

  useEffect(() => {
    return () => {
      uploading.forEach((t) => URL.revokeObjectURL(t.blobUrl));
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const slotsRemaining = Math.max(0, maxCount - videos.length - uploading.length);
  const canAdd = slotsRemaining > 0 && !disabled;

  const updateTile = (id: string, patch: Partial<UploadingTile>) =>
    setUploading((prev) => prev.map((t) => (t.id === id ? { ...t, ...patch } : t)));

  const removeTile = (id: string) =>
    setUploading((prev) => {
      const tile = prev.find((t) => t.id === id);
      if (tile) URL.revokeObjectURL(tile.blobUrl);
      return prev.filter((t) => t.id !== id);
    });

  const handleFiles = async (files: FileList | File[]) => {
    const list = Array.from(files).slice(0, slotsRemaining);
    for (const file of list) {
      if (!file.type.startsWith('video/')) continue;
      if (file.size / (1024 * 1024) > 200) continue;

      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
      const blobUrl = URL.createObjectURL(file);
      const tile: UploadingTile = {
        id,
        blobUrl,
        thumbnailUrl: '',
        progress: 0,
        error: null,
        fileName: file.name,
      };
      setUploading((prev) => [...prev, tile]);

      const thumb = await extractVideoThumbnail(file).catch(() => null);
      if (thumb?.dataUrl) updateTile(id, { thumbnailUrl: thumb.dataUrl });

      try {
        const result = await uploadVideo(file, thumb?.blob ?? null, (p) =>
          updateTile(id, { progress: p }),
        );
        // Append to videos list, then remove the uploading tile.
        onChange([
          ...videos,
          { url: result.url, thumbnailUrl: result.thumbnailUrl ?? thumb?.dataUrl ?? '' },
        ]);
        removeTile(id);
      } catch (err) {
        const apiErr = extractApiError(err);
        updateTile(id, {
          error:
            apiErr.status === 404
              ? 'Signed-URL endpoint missing (POST /admin/uploads/video/signed-url)'
              : `Upload failed: ${apiErr.message}`,
        });
      }
    }
  };

  const onPick = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) void handleFiles(e.target.files);
    if (inputRef.current) inputRef.current.value = '';
  };

  const onDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(false);
    if (!canAdd) return;
    if (e.dataTransfer.files) void handleFiles(e.dataTransfer.files);
  };

  const removeAt = (idx: number) => {
    onChange(videos.filter((_, i) => i !== idx));
  };

  return (
    <div className="space-y-3">
      <div
        className={cn(
          'flex flex-wrap gap-3 rounded-lg p-2 transition-colors',
          dragOver && 'bg-accentSoft/40 ring-2 ring-accent/40',
        )}
        onDragOver={(e) => {
          e.preventDefault();
          if (canAdd) setDragOver(true);
        }}
        onDragLeave={() => setDragOver(false)}
        onDrop={onDrop}
      >
        {videos.map((v, idx) => (
          <Tile
            key={`${v.url || 'pending'}-${idx}`}
            videoUrl={v.url}
            thumbnailUrl={v.thumbnailUrl ?? ''}
            index={idx}
            onRemove={() => removeAt(idx)}
            disabled={disabled}
          />
        ))}

        {uploading.map((t) => (
          <UploadingTileView
            key={t.id}
            tile={t}
            onCancel={() => removeTile(t.id)}
            disabled={disabled}
          />
        ))}

        {canAdd ? (
          <button
            type="button"
            onClick={() => inputRef.current?.click()}
            className={cn(
              'w-32 aspect-[9/16] rounded-md border-2 border-dashed border-line bg-white/40 flex flex-col items-center justify-center gap-1.5 transition-colors',
              'hover:border-accent/40 hover:bg-accentSoft/40',
              'focus:outline-none focus-visible:shadow-ring',
            )}
          >
            <Plus className="h-5 w-5 text-accent" />
            <span className="text-xs font-medium text-ink">Add reel</span>
            <span className="text-2xs text-inkFaint">
              {videos.length + uploading.length}/{maxCount}
            </span>
          </button>
        ) : null}
      </div>

      <p className="text-2xs text-inkFaint">
        Up to {maxCount} videos · mp4/webm/mov · max 200 MB each ·{' '}
        {videos.length === 0 && uploading.length === 0
          ? 'drop multiple files at once to queue them'
          : `${videos.length}/${maxCount} saved`}
      </p>

      <input
        ref={inputRef}
        type="file"
        accept="video/*"
        multiple
        onChange={onPick}
        className="hidden"
      />
    </div>
  );
}

interface TileProps {
  videoUrl: string;
  thumbnailUrl: string;
  index: number;
  onRemove: () => void;
  disabled?: boolean;
}

function Tile({ videoUrl, thumbnailUrl, index, onRemove, disabled }: TileProps) {
  return (
    <div className="relative w-32 aspect-[9/16] rounded-md border border-line overflow-hidden bg-black/5 group">
      {videoUrl ? (
        <video
          src={videoUrl}
          className="w-full h-full object-cover"
          muted
          loop
          autoPlay
          playsInline
          poster={thumbnailUrl || undefined}
        />
      ) : thumbnailUrl ? (
        <img src={thumbnailUrl} alt="" className="w-full h-full object-cover" />
      ) : (
        <div className="w-full h-full bg-accentSoft/40" />
      )}
      <span className="absolute top-1 left-1 inline-flex items-center gap-1 px-1.5 py-0.5 text-2xs font-mono bg-black/60 text-white rounded">
        <Video className="h-3 w-3" /> {index + 1}
      </span>
      {!disabled ? (
        <button
          type="button"
          onClick={onRemove}
          className="absolute top-1 right-1 h-6 w-6 rounded-md bg-black/50 text-white inline-flex items-center justify-center opacity-0 group-hover:opacity-100 hover:bg-danger transition"
          aria-label={`Remove video ${index + 1}`}
        >
          <Trash2 className="h-3 w-3" />
        </button>
      ) : null}
    </div>
  );
}

interface UploadingTileViewProps {
  tile: UploadingTile;
  onCancel: () => void;
  disabled?: boolean;
}

function UploadingTileView({ tile, onCancel, disabled }: UploadingTileViewProps) {
  return (
    <div className="relative w-32 aspect-[9/16] rounded-md border border-line overflow-hidden bg-black/5 group">
      {tile.thumbnailUrl ? (
        <img src={tile.thumbnailUrl} alt="" className="w-full h-full object-cover opacity-70" />
      ) : (
        <video src={tile.blobUrl} className="w-full h-full object-cover opacity-70" muted />
      )}
      <div className="absolute inset-0 flex flex-col justify-end p-2">
        {tile.error ? (
          <p className="text-2xs text-white bg-danger/80 rounded px-1 py-0.5">{tile.error}</p>
        ) : (
          <>
            <div className="flex items-center gap-1 text-2xs text-white bg-black/50 rounded px-1.5 py-0.5 self-start">
              <Loader2 className="h-3 w-3 animate-spin" /> {tile.progress}%
            </div>
            <div className="mt-1 h-1 rounded-full bg-black/30 overflow-hidden">
              <div className="h-full bg-accent transition-all" style={{ width: `${tile.progress}%` }} />
            </div>
          </>
        )}
      </div>
      {(tile.error || disabled) && !disabled ? (
        <button
          type="button"
          onClick={onCancel}
          className="absolute top-1 right-1 h-6 w-6 rounded-md bg-black/60 text-white inline-flex items-center justify-center hover:bg-danger"
        >
          <Trash2 className="h-3 w-3" />
        </button>
      ) : null}
    </div>
  );
}
