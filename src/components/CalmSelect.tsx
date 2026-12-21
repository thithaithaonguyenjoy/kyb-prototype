import { useEffect, useRef, useState } from 'react';
import { Select, type SelectProps } from 'antd';
import { ChevronDown } from 'lucide-react';

/**
 * antd Select with the dropdown behaviour from the designer's feedback (CLAUDE.md):
 * - opens with a 120ms fade (no slide, no scale): transitionName "calm-fade"
 * - once the pointer has been inside the dropdown, leaving trigger + dropdown fades it
 *   out over 300ms and then closes it; coming back cancels
 * - mouse and keyboard share one highlight (antd default), it flips upwards when there
 *   is no room below (antd default)
 * - selecting keeps the dropdown as it is: only option state, tags and lists change
 */
export function CalmSelect<V = unknown>(props: SelectProps<V>) {
  const { classNames, popupRender, onOpenChange, open: openProp, ...rest } = props;
  const [open, setOpen] = useState(false);
  const [fading, setFading] = useState(false);
  const armed = useRef(false);
  const inside = useRef({ trigger: false, popup: false });
  const timer = useRef<number | undefined>(undefined);

  const isOpen = openProp ?? open;
  useEffect(() => () => window.clearTimeout(timer.current), []);

  const change = (next: boolean) => {
    window.clearTimeout(timer.current);
    if (next) {
      armed.current = false;
      setFading(false);
    }
    setOpen(next);
    onOpenChange?.(next);
  };

  const cancelFade = () => {
    window.clearTimeout(timer.current);
    setFading(false);
  };
  const maybeFade = () => {
    if (!isOpen || !armed.current) return;
    if (inside.current.trigger || inside.current.popup) return;
    setFading(true);
    timer.current = window.setTimeout(() => change(false), 300);
  };
  const enter = (where: 'trigger' | 'popup') => (e: React.PointerEvent) => {
    if (e.pointerType !== 'mouse') return;
    inside.current[where] = true;
    if (where === 'popup') armed.current = true;
    cancelFade();
  };
  const leave = (where: 'trigger' | 'popup') => (e: React.PointerEvent) => {
    if (e.pointerType !== 'mouse') return;
    inside.current[where] = false;
    // wait a tick: moving between trigger and dropdown fires leave then enter
    window.setTimeout(maybeFade, 0);
  };

  const merged = (classNames ?? {}) as NonNullable<SelectProps['classNames']> & { popup?: { root?: string } };
  return (
    <div className="calm-select" onPointerEnter={enter('trigger')} onPointerLeave={leave('trigger')}>
      <Select<V>
        transitionName="calm-fade"
        // Figma Select ".Suffix Icon": Aptvise chevron-down, 12px
        suffixIcon={<ChevronDown size={12} />}
        {...rest}
        open={isOpen}
        onOpenChange={change}
        classNames={{
          ...merged,
          popup: { ...merged.popup, root: [merged.popup?.root, fading && 'is-fading'].filter(Boolean).join(' ') },
        }}
        popupRender={(menu) => (
          <div onPointerEnter={enter('popup')} onPointerLeave={leave('popup')}>
            {popupRender ? popupRender(menu) : menu}
          </div>
        )}
      />
    </div>
  );
}
