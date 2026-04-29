import type { ComponentType, LazyExoticComponent } from 'react';
import type { RouteObject } from 'react-router-dom';
import type { LucideIcon } from 'lucide-react';
import type { ReferenceManifest } from './reference-types';

export interface ProjectManifest {
  /** Stable id used in URLs and registry keys. */
  id: string;
  /** Short display name for the dropdown. */
  name: string;
  /** Optional codename (italic subtitle in the dropdown). */
  codename?: string;
  /** One-line description shown on the home page card. */
  description: string;
  /** Base path. Final route is `/p/<id>` mounted on this layout. */
  basePath: string;
  /** Lucide icon component. */
  icon: LucideIcon;
  /** Color accent (Tailwind color class fragment, e.g. "cyan", "amber"). */
  accent?: string;
  /** Layout component that wraps the project's nested routes. */
  layout: ComponentType | LazyExoticComponent<ComponentType>;
  /** Nested route children mounted under basePath. */
  routes: RouteObject[];
  /** Default child path within the project (e.g. "dashboard"). */
  defaultChild: string;
  /** Build/dev status badge. */
  status?: 'active' | 'beta' | 'planned';
  /** Reference data: data-sources graph, formulas, test cases, validation. */
  reference?: ReferenceManifest;
}
