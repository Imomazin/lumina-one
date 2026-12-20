import { AuthProvider } from './contexts/AuthContext';
import { Link } from 'react-router-dom';
import { RiskRoutes } from './RiskRoutes';

export function RiskModule() {
  return (
    <AuthProvider>
      <div className="bg-[#2b1d30] text-[#f1d6e5] px-4 py-3 text-sm border-b border-[#76526f]">Legacy Risk demonstration. Sample records and local identity are not enterprise data. <Link className="underline" to="/app/risk-studio">Open operational Risk studio</Link> · <Link className="underline" to="/app/risk-studio/integrations">Live connections</Link></div><RiskRoutes />
    </AuthProvider>
  );
}
