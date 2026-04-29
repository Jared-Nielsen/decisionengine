import type { ProjectManifest } from './types';
import { compressorPdmProject }      from './compressor-pdm';
import { ipWatcherProject }          from './ip-watcher';
import { tagGapProject }             from './tag-gap';
import { assetLifecycleProject }     from './asset-lifecycle';
import { iacGeneratorProject }       from './iac-generator';
import { dldaProject }               from './dlda';
import { patchingSchedulerProject }  from './patching-scheduler';
import { evoProject }                from './evo';
import { tarSchedulerProject }  from './tar-scheduler';

/**
 * Add new sub-projects here. Each project provides its own layout, routes,
 * and metadata; the shell renders them under /p/<id>/<...children>.
 */
export const projects: ProjectManifest[] = [
  compressorPdmProject,
  ipWatcherProject,
  tagGapProject,
  assetLifecycleProject,
  iacGeneratorProject,
  dldaProject,
  patchingSchedulerProject,
  evoProject,
  tarSchedulerProject,
];

export const projectsById: Record<string, ProjectManifest> = Object.fromEntries(
  projects.map((p) => [p.id, p])
);
