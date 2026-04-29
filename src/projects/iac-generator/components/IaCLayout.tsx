import { Outlet } from 'react-router-dom';
import { IaCGeneratorSidebar } from './Sidebar';

export function IaCLayout() {
  return (
    <div className="mx-auto flex max-w-[1600px]">
      <IaCGeneratorSidebar />
      <div className="min-w-0 flex-1 p-4">
        <Outlet />
      </div>
    </div>
  );
}
