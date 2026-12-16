import { useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useGovernance } from '../context/GovernanceContext.tsx';
import { Role } from '../types/index.ts';

export const useUrlParamsSync = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const { state, setRole, setPhase } = useGovernance();

  // On initial mount or URL parameter change, sync URL to context
  useEffect(() => {
    const roleParam = searchParams.get('role');
    const validRoles: Role[] = ['REGULATOR', 'ENGINEER', 'EXECUTIVE', 'RESEARCHER', 'FINANCIAL_INSTITUTION'];
    
    if (roleParam && validRoles.includes(roleParam.toUpperCase() as Role)) {
      const normalizedRole = roleParam.toUpperCase() as Role;
      if (normalizedRole !== state.role) {
        setRole(normalizedRole);
      }
    }

    const layerParam = searchParams.get('layer');
    if (layerParam && layerParam !== state.phase) {
      setPhase(layerParam);
    }
  }, []);

  // When context role or phase changes, persist to URL search parameters
  useEffect(() => {
    const currentRole = searchParams.get('role');
    const currentLayer = searchParams.get('layer');

    const newParams = new URLSearchParams(searchParams);
    let changed = false;

    if (currentRole !== state.role) {
      newParams.set('role', state.role);
      changed = true;
    }

    if (currentLayer !== state.phase) {
      newParams.set('layer', state.phase);
      changed = true;
    }

    if (changed) {
      setSearchParams(newParams, { replace: true });
    }
  }, [state.role, state.phase, searchParams, setSearchParams]);
};
