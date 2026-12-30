// Composables
import { useFileDrop } from '../fileDrop'

function createFile (name: string) {
  return {
    isFile: true,
    name,
    file: (resolve: (file: File) => void) => resolve(new File([], name)),
  }
}

function createFolder (name: string, children: unknown[]) {
  return {
    isDirectory: true,
    name,
    createReader: () => {
      const remaining = [...children]
      return {
        readEntries: (resolve: (entries: unknown[]) => void) => resolve(remaining.splice(0, 100)),
      }
    },
  }
}

describe('fileDrop', () => {
  it('should read folders that are returned in several batches', async () => {
    const names = Array.from({ length: 250 }, (_, i) => `${i}.txt`)
    const nested = createFolder('nested', names.map(createFile))
    const folder = createFolder('folder', [...names.map(createFile), nested])
    const items = [{ kind: 'file', webkitGetAsEntry: () => folder }]

    const files = await useFileDrop().handleDrop({ dataTransfer: { items } } as unknown as DragEvent)

    expect(files.map(file => file.name)).toEqual([...names, ...names])
  })

  it.each([
    ['file', { isFile: true, name: 'a.txt', file: (_: unknown, reject: (error: Error) => void) => reject(new Error('unreadable')) }],
    ['folder', {
      isDirectory: true,
      name: 'nested',
      createReader: () => ({
        readEntries: (_: unknown, reject: (error: Error) => void) => reject(new Error('unreadable')),
      }),
    }],
  ])('should reject when a %s inside a folder cannot be read', async (_, entry) => {
    const items = [{ kind: 'file', webkitGetAsEntry: () => createFolder('folder', [entry]) }]

    await expect(useFileDrop().handleDrop({ dataTransfer: { items } } as unknown as DragEvent))
      .rejects.toThrow('unreadable')
  })
})
