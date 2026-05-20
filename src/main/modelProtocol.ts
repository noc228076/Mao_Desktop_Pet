import fs from 'node:fs/promises';
import path from 'node:path';
import { net, protocol } from 'electron';
import { getBuiltinModel, getModelRecord, MODEL_SCHEME } from './models.js';

export function registerModelScheme(): void {
  protocol.registerSchemesAsPrivileged([
    {
      scheme: MODEL_SCHEME,
      privileges: {
        standard: true,
        secure: true,
        supportFetchAPI: true,
        corsEnabled: true
      }
    }
  ]);
}

export function registerModelProtocol(): void {
  protocol.handle(MODEL_SCHEME, async (request) => {
    const filePath = resolveModelFile(request.url);

    if (filePath.endsWith('.model3.json')) {
      return new Response(await readPatchedModelSettings(filePath), {
        headers: {
          'content-type': 'application/json; charset=utf-8'
        }
      });
    }

    return net.fetch(pathToFileURL(filePath));
  });
}

function resolveModelFile(requestUrl: string): string {
  const url = new URL(requestUrl);
  const model = getModelRecord(url.hostname) ?? getBuiltinModel();
  const modelRoot = path.dirname(model.entryPath);
  const requestedPath = decodeURIComponent(url.pathname.replace(/^\/+/, '')) || path.basename(model.entryPath);
  const resolvedPath = path.resolve(modelRoot, requestedPath);
  const relativePath = path.relative(modelRoot, resolvedPath);

  if (relativePath.startsWith('..') || path.isAbsolute(relativePath)) {
    throw new Error('Blocked model resource outside the selected model directory.');
  }

  return resolvedPath;
}

async function readPatchedModelSettings(filePath: string): Promise<string> {
  const settings = JSON.parse(await fs.readFile(filePath, 'utf8')) as {
    HitAreas?: Array<{ Id: string; Name: string }>;
  };

  settings.HitAreas = settings.HitAreas?.map((hitArea) => {
    if (hitArea.Id === 'HitAreaHead' && !hitArea.Name) {
      return { ...hitArea, Name: 'Head' };
    }

    if (hitArea.Id === 'HitAreaBody' && !hitArea.Name) {
      return { ...hitArea, Name: 'Body' };
    }

    return hitArea;
  });

  return JSON.stringify(settings);
}

function pathToFileURL(filePath: string): string {
  const normalizedPath = path.resolve(filePath).replace(/\\/g, '/');
  const encodedPath = normalizedPath
    .split('/')
    .map((segment, index) => {
      if (index === 0 && segment.endsWith(':')) {
        return segment;
      }

      return encodeURIComponent(segment);
    })
    .join('/');

  return `file:///${encodedPath}`;
}
