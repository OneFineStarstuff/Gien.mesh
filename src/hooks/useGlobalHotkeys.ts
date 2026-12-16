import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useGovernance } from '../context/GovernanceContext.tsx';
import { eventMatchesCombo } from '../components/common/HotkeyConfigModal.tsx';

/**
 * Global hotkey dispatcher hook wiring configurable shortcuts (e.g. Ctrl+K
 * Command Palette, Ctrl+D Dashboard navigation) across the GIEN platform.
 */
export function useGlobalHotkeys(): void {
  const navigate = useNavigate();
  const {
    hotkeyConfig,
    commandPaletteOpen,
    hotkeyModalOpen,
    setCommandPaletteOpen,
    setHotkeyModalOpen,
  } = useGovernance();

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (hotkeyModalOpen) return;

      const target = e.target as HTMLElement | null;
      const isEditable =
        !!target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable);

      if (isEditable && !e.ctrlKey && !e.metaKey && !e.altKey) {
        return;
      }

      if (eventMatchesCombo(e, hotkeyConfig.OPEN_COMMAND_PALETTE.combo)) {
        e.preventDefault();
        setCommandPaletteOpen(!commandPaletteOpen);
        return;
      }

      if (eventMatchesCombo(e, hotkeyConfig.OPEN_HOTKEY_CONFIG.combo)) {
        e.preventDefault();
        setHotkeyModalOpen(!hotkeyModalOpen);
        return;
      }

      const navBindings = [
        hotkeyConfig.GO_DASHBOARD,
        hotkeyConfig.GO_COMPLIANCE_MATRIX,
        hotkeyConfig.GO_COMPLIANCE_SCANNER,
        hotkeyConfig.GO_RISK_INDICES,
        hotkeyConfig.GO_SUBMISSION_PACKAGES,
      ];

      for (const binding of navBindings) {
        if (binding.route && eventMatchesCombo(e, binding.combo)) {
          e.preventDefault();
          navigate(binding.route);
          return;
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [hotkeyConfig, commandPaletteOpen, hotkeyModalOpen, navigate, setCommandPaletteOpen, setHotkeyModalOpen]);
}
