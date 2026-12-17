import { Plus } from "lucide-react";
import { useFolderDialog } from "./useFolderDialog";
import { Link, useSearchParams } from "react-router-dom";
import {
  SidebarGroup, SidebarGroupLabel, SidebarMenu, SidebarMenuButton, SidebarMenuItem, useSidebar,
} from "@/components/ui/sidebar";
import { folderUrl, useLibrary } from "./useLibrary";
import { FolderIcon } from "./FolderIcon";

export function FolderNavigation() {
  const open = useFolderDialog();
  const { folders, unfiled, contents, loading, foldersLoading, foldersError } = useLibrary();
  const { setOpenMobile } = useSidebar();
  const [params] = useSearchParams();
  if (loading || foldersLoading || foldersError) return null;
  const links = unfiled.length ? [{ id: "unfiled", name: "Unfiled", color: undefined }, ...folders] : folders;
  return (
    <SidebarGroup className="px-3 group-data-[collapsible=icon]:px-2">
      <SidebarGroupLabel className="font-bold tracking-widest uppercase">Reading folders</SidebarGroupLabel>
      <SidebarMenu>
        {links.map(({ id, name, color }) => (
          <SidebarMenuItem key={id}>
            <SidebarMenuButton
              render={<Link to={folderUrl(id)} onClick={() => setOpenMobile(false)} aria-label={name} />}
              isActive={params.get("folder") === id}
              tooltip={name}
              className="h-9 px-3"
            >
              <FolderIcon color={color} filled={!!contents.get(id)?.length} />
              <span className="flex-1 truncate">{name}</span>
              <span className="text-xs text-library-muted-foreground">{contents.get(id)?.length}</span>
            </SidebarMenuButton>
          </SidebarMenuItem>
        ))}
        <SidebarMenuItem>
          <SidebarMenuButton tooltip="Add folder" onClick={event => {
            setOpenMobile(false);
            open({ kind: "create" }, event.currentTarget);
          }}>
            <Plus /><span>Add folder</span>
          </SidebarMenuButton>
        </SidebarMenuItem>
      </SidebarMenu>
    </SidebarGroup>
  );
}
