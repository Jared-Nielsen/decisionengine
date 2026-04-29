import { useLocation } from 'react-router-dom';
import { projectsById } from '@/projects/registry';
import type { ReferenceManifest } from '@/projects/reference-types';

/**
 * Reads the active project id from the URL (`/p/<id>/...`) and returns its
 * reference manifest. Throws if the active project doesn't have one.
 */
export function useReferenceManifest(): { projectId: string; manifest: ReferenceManifest } {
  const location = useLocation();
  const m = location.pathname.match(/^\/p\/([^/]+)/);
  const projectId = m?.[1] ?? '';
  const project = projectsById[projectId];
  if (!project?.reference) {
    throw new Error(`Project ${projectId} does not have a reference manifest.`);
  }
  return { projectId, manifest: project.reference };
}
