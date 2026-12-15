import {notFound} from 'next/navigation';
import {roles} from '../roles';
import Workspace from './workspace';
export default async function Page({params}:{params:Promise<{portal:string}>}){
 const {portal}=await params;const role=roles.find(r=>r[0]===portal);if(!role)notFound();return <Workspace role={role[1]} name={role[2]} description={role[3]}/>;
}
