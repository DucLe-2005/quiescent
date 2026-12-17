import { useState } from "react";
import { ChevronRight, Plus } from "lucide-react";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import type { LibraryItem, ReadingFolder } from "@/types/library";
import { FolderIcon } from "./FolderIcon";
import { FolderMenu } from "./FolderMenu";
import { useFolderDialog } from "./useFolderDialog";
import { folderUrl, useLibrary } from "./useLibrary";

function readingLabel(count: number) {
  return count + (count === 1 ? " reading" : " readings");
}

export function ReadingCount({ items, overview = false }: { items: LibraryItem[]; overview?: boolean }) {
  const finished = items.filter(item => item.state === "finished").length;
  return (
    <>
      <span className="folder-count text-library-muted-foreground tabular-nums">
        {readingLabel(items.length)}{(!overview || items.length > 0) && " · " + finished + " finished"}
      </span>
      {overview && items.length > 0 && (
        <span className="folder-track" aria-hidden="true">
          <span style={{ width: (finished / items.length) * 100 + "%" }} />
        </span>
      )}
    </>
  );
}

function FolderEntry({ folder, grid }: { folder: ReadingFolder; grid: boolean }) {
  const { contents } = useLibrary();
  const items = contents.get(folder.id) ?? [];
  return (
    <li className="folder-entry" data-grid={grid}>
      <Link to={folderUrl(folder.id)}>
        <FolderIcon color={folder.color} filled={items.length > 0} className={grid ? "size-10" : "size-6"} />
        <span className="font-bold wrap-anywhere">{folder.name}</span>
        <ReadingCount items={items} overview />
      </Link>
      <FolderMenu folder={folder} />
    </li>
  );
}

export function FolderOverview() {
  const open = useFolderDialog();
  const { folders, items, unfiled } = useLibrary();
  const [grid, setGrid] = useState(false);
  const [search, setSearch] = useState("");
  const query = search.trim().normalize("NFC").toLowerCase();
  const visible = folders.filter(folder => folder.name.toLowerCase().includes(query));

  return (
    <div className="grid max-w-[60rem] gap-4 text-sm">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="workspace-title text-[clamp(2rem,5cqw,2.5rem)] leading-none">Reading folders</h2>
          <p className="mt-2 text-library-muted-foreground">
            {folders.length} {folders.length === 1 ? "folder" : "folders"} · {readingLabel(items.length)}
          </p>
        </div>
        <Button size="lg" className="folder-primary" onClick={event => open({ kind: "create" }, event.currentTarget)}>
          <Plus />New folder
        </Button>
      </div>
      <div className="flex items-center gap-3">
        <input type="search" className="folder-input max-w-[25rem] pl-3" aria-label="Search folders" placeholder="Search folders"
          value={search} onChange={event => setSearch(event.target.value)} />
        <div className="flex shrink-0 rounded-lg border border-library-border bg-(--q-sidebar) p-0.5" role="group" aria-label="Folder layout">
          {["Grid", "List"].map(mode => (
            <button key={mode} type="button" aria-pressed={grid === (mode === "Grid")} onClick={() => setGrid(mode === "Grid")}
              className="h-8 cursor-pointer rounded-md px-2.5 aria-pressed:bg-card aria-pressed:font-bold aria-pressed:text-(--q-harbor)">
              {mode}
            </button>
          ))}
        </div>
      </div>
      {unfiled.length > 0 && (
        <Link to={folderUrl("unfiled")} className="flex items-center gap-3 rounded-[10px] border border-library-border bg-(--workspace-reading-bg) px-4 py-2 hover:border-(--q-harbor)">
          <FolderIcon className="size-7" />
          <span className="grid gap-0.5">
            <span className="font-bold">Unfiled readings</span>
            <span className="text-[13px] text-(--q-text)">{readingLabel(unfiled.length)}</span>
          </span>
          <ChevronRight className="ml-auto size-4 text-(--q-harbor)" />
        </Link>
      )}
      <div className="flex items-baseline gap-2">
        <h2 className="workspace-title text-[22px] leading-tight">My folders</h2>
        <span className="text-[13px] text-library-muted-foreground">{folders.length}</span>
      </div>
      {visible.length ? (
        <ul className={grid ? "-mt-2 grid grid-cols-[repeat(auto-fill,minmax(min(15rem,100%),1fr))] gap-4" : "-mt-2 grid gap-2"}>
          {visible.map(folder => <FolderEntry key={folder.id} folder={folder} grid={grid} />)}
        </ul>
      ) : (
        <p role="status" className="py-5 text-sm text-library-muted-foreground">
          {query ? "No folders match your search." : "Create a folder to organize your readings."}
        </p>
      )}
    </div>
  );
}
