import { plugins } from './plugins';
import type { ModelFile } from './types';

// Models are downloaded once, checked, and kept in the app's documents folder.

const running = new Map<string, Promise<string>>();

/** The model's path on the phone. Downloads it first when it is not there yet. */
export function ensureModel(model: ModelFile, onProgress: (percent: number) => void): Promise<string> {
  let job = running.get(model.file);
  if (!job) {
    job = download(model, onProgress).finally(() => running.delete(model.file));
    running.set(model.file, job);
  }
  return job;
}

async function download(model: ModelFile, onProgress: (percent: number) => void): Promise<string> {
  const { files } = (await plugins()).speech;
  const folder = `${(await files.paths()).documentDirectory}/models`;
  const path = `${folder}/${model.file}`;
  const part = `${path}.part`;
  if ((await files.exists(path)) && Number((await files.stat(path)).size) === model.bytes) return path;
  if (!(await files.exists(folder))) await files.mkdir(folder);

  const { freeSpace } = await files.getFSInfo();
  if (freeSpace < model.bytes + 200e6) {
    throw new Error(`Not enough free space: ${model.file} needs ${Math.ceil(model.bytes / 1e6)} MB.`);
  }
  const { promise } = files.downloadFile({
    fromUrl: model.url,
    toFile: part,
    progress: (e: any) => onProgress(Math.floor((100 * e.bytesWritten) / model.bytes)),
  });
  const { statusCode } = await promise;
  const size = statusCode === 200 ? Number((await files.stat(part)).size) : 0;
  if (size !== model.bytes || (await files.hash(part, 'sha256')).toLowerCase() !== model.sha256) {
    if (await files.exists(part)) await files.unlink(part);
    throw new Error(`Downloading ${model.file} failed (HTTP ${statusCode}). Check the connection and try again.`);
  }
  if (await files.exists(path)) await files.unlink(path);
  await files.moveFile(part, path);
  return path;
}
