type Fetcher = typeof fetch

export const SCRCPY_SERVER_PATH = '/scrcpy-server.jar'

export async function fetchServerBinary(
  fetcher: Fetcher = fetch,
  url: string = SCRCPY_SERVER_PATH,
): Promise<ReadableStream<Uint8Array>> {
  const response = await fetcher(url)
  if (!response.ok) {
    throw new Error('无法加载 Scrcpy Server')
  }
  return response.body ?? new ReadableStream({
    start(controller) {
      response.arrayBuffer().then((buf) => {
        controller.enqueue(new Uint8Array(buf))
        controller.close()
      })
    },
  })
}
