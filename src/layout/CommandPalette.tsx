import { useEffect, useState } from 'react';
import { Modal } from '@/ui/Modal';

export function useCommandPalette() {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setOpen((o) => !o);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);
  return { open, setOpen };
}

export function CommandPaletteModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  return (
    <Modal open={open} onClose={onClose} title="Command palette" size="md">
      <p className="text-sm text-inkDim">Coming soon.</p>
      <p className="text-xs text-inkFaint mt-2">
        Quick navigation, search, and actions will live here.
      </p>
    </Modal>
  );
}
