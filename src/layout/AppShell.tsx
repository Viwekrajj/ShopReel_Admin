import { Outlet } from 'react-router-dom';
import { Sidebar } from './Sidebar';
import { TopBar } from './TopBar';
import { CommandPaletteModal, useCommandPalette } from './CommandPalette';

export function AppShell() {
  const { open, setOpen } = useCommandPalette();

  return (
    <div className="h-screen flex">
      <Sidebar />
      <div className="flex-1 flex flex-col min-w-0">
        <TopBar onCommandK={() => setOpen(true)} />
        <main className="flex-1 overflow-y-auto">
          <div className="p-8 max-w-[1600px] mx-auto">
            <Outlet />
          </div>
        </main>
      </div>
      <CommandPaletteModal open={open} onClose={() => setOpen(false)} />
    </div>
  );
}
