// Types
type FileSelection = { file: File, path: string }

export function useFileDrop () {
  function getTransfer (e: DragEvent | ClipboardEvent): DataTransfer | null {
    return (e as DragEvent).dataTransfer ?? (e as ClipboardEvent).clipboardData ?? null
  }

  function hasFilesOrFolders (e: DragEvent | ClipboardEvent): boolean {
    const transfer = getTransfer(e)
    const entries = [...transfer?.items ?? []]
      .filter(x => x.kind === 'file')
      .map(x => x.webkitGetAsEntry())
      .filter(Boolean)

    return entries.length > 0 || [...transfer?.files ?? []].length > 0
  }

  function isDraggingFiles (e: DragEvent): boolean {
    return e.dataTransfer?.types.includes('Files') ?? false
  }

  async function handleDrop (e: DragEvent | ClipboardEvent) {
    const transfer = getTransfer(e)
    const result: File[] = []

    const entries = [...transfer?.items ?? []]
      .filter(x => x.kind === 'file')
      .map(x => x.webkitGetAsEntry())
      .filter(Boolean)

    if (entries.length) {
      for (const entry of entries) {
        const files = await traverseFileTree(entry!, appendIfDirectory('.', entry!))
        result.push(...files.map(x => x.file))
      }
    } else {
      result.push(...[...transfer?.files ?? []])
    }

    return result
  }

  return {
    handleDrop,
    hasFilesOrFolders,
    isDraggingFiles,
  }
}

async function traverseFileTree (item: FileSystemEntry, path = ''): Promise<FileSelection[]> {
  const files = [] as FileSelection[]
  if (item.isFile) {
    const file = await new Promise<File>((resolve, reject) => {
      (item as FileSystemFileEntry).file(resolve, reject)
    })
    files.push({ file, path })
  } else if (item.isDirectory) {
    const directoryReader = (item as FileSystemDirectoryEntry).createReader()
    let entries: FileSystemEntry[]
    do {
      // Chromium returns at most 100 entries per call, an empty batch marks the end
      entries = await new Promise((resolve, reject) => directoryReader.readEntries(resolve, reject))
      for (const entry of entries) {
        files.push(...(await traverseFileTree(entry, appendIfDirectory(path, entry))))
      }
    } while (entries.length)
  }
  return files
}

function appendIfDirectory (path: string, item: FileSystemEntry) {
  return item.isDirectory
    ? `${path}/${item.name}`
    : path
}
