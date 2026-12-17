import {
  ComponentPropsWithoutRef,
  FC,
  forwardRef,
  useCallback,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { cn } from '@arcanejs/toolkit-frontend/util';
import { cnd } from '../styling';
import { Icon } from '@arcanejs/toolkit-frontend/components/core';
import { TooltipWrapper, type TooltipProps } from '../tooltip';
import {
  useLongPressable,
  usePressable,
  type PressableOnClickListener,
} from '../input';
import { clsControlPosition, type ControlPosition } from './utils';
import { Spinner } from '../spinner';

export type ControlButtonVariant =
  | 'standard'
  | 'border'
  | 'group'
  | 'grid'
  | 'large'
  | 'table-row'
  | 'toolbar'
  | 'titlebar'
  | 'properties';

export type ControlButtonProps = Omit<
  ComponentPropsWithoutRef<'button'>,
  'children' | 'onClick' | 'title'
> &
  Pick<
    ControlButtonFrameProps,
    | 'variant'
    | 'active'
    | 'touching'
    | 'title'
    | 'tooltipSide'
    | 'position'
    | 'primary'
    | 'destructive'
    | 'loading'
  > & {
    onClick: PressableOnClickListener;
  } & (
    | { children: ReactNode; icon?: string }
    | { children?: undefined; icon: string }
  );

type ControlButtonFrameProps = Omit<
  ComponentPropsWithoutRef<'button'>,
  'children' | 'title'
> & {
  children?: ReactNode;
  icon?: string;
  variant?: ControlButtonVariant;
  active?: boolean;
  touching?: boolean;
  title?: ReactNode;
  tooltipSide?: TooltipProps['side'];
  position?: ControlPosition;
  primary?: boolean;
  destructive?: boolean;
  iconOnly?: boolean;
  loading?: boolean;
};

export const clsControlButton = ({
  variant,
  active,
  touching,
  position,
  className,
  primary,
  destructive,
  iconOnly,
}: Pick<
  ControlButtonFrameProps,
  | 'variant'
  | 'active'
  | 'touching'
  | 'position'
  | 'className'
  | 'primary'
  | 'destructive'
  | 'iconOnly'
>) =>
  cn(
    `sigil-control-button`,
    cnd(variant === 'border', `sigil-control-button-variant-border`),
    cnd(variant === 'group', `sigil-control-button-variant-group`),
    cnd(variant === 'large', `sigil-control-button-variant-large`),
    cnd(variant === 'properties', `sigil-control-button-variant-properties`),
    cnd(variant === 'table-row', `sigil-control-button-variant-table-row`),
    cnd(variant === 'toolbar', `sigil-control-button-variant-toolbar`),
    cnd(variant === 'titlebar', `sigil-control-button-variant-titlebar`),
    cnd(
      iconOnly && (variant === 'toolbar' || variant === 'titlebar'),
      `aspect-square`,
    ),
    cnd(touching, `sigil-control-button-touching`),
    cnd(active, `sigil-control-button-active`),
    cnd(touching && active, `sigil-control-button-active-touching`),
    cnd(primary, `sigil-control-button-primary`),
    cnd(destructive, `sigil-control-button-destructive`),
    clsControlPosition(position),
    className,
  );

const ControlButtonFrame = forwardRef<
  HTMLButtonElement,
  ControlButtonFrameProps
>(
  (
    {
      children,
      className,
      type,
      variant = 'toolbar',
      icon,
      active,
      touching,
      disabled,
      title,
      tooltipSide,
      position,
      primary,
      destructive,
      loading,
      ...props
    },
    ref,
  ) => {
    const btn = (
      <button
        {...props}
        ref={ref}
        type={type ?? 'button'}
        disabled={disabled || loading}
        className={clsControlButton({
          variant,
          active,
          touching,
          position,
          primary,
          destructive,
          className,
          iconOnly: !children,
        })}
      >
        <span>
          {icon && (
            <Icon
              icon={icon}
              className={cn(
                cnd(loading, 'opacity-0'),
                cnd(
                  children,
                  'text-sigil-control-icon',
                  'text-sigil-control-icon-solo',
                ),
              )}
            />
          )}
          {children && (
            <span
              className={cn(
                'sigil-control-button-span-inner',
                cnd(loading, 'opacity-0'),
              )}
            >
              {children}
            </span>
          )}
          {loading && (
            <span className="absolute inset-0 flex items-center justify-center">
              <Spinner variant="ring" />
            </span>
          )}
        </span>
      </button>
    );
    if (!title) return btn;
    return (
      <TooltipWrapper tooltip={title} side={tooltipSide}>
        {btn}
      </TooltipWrapper>
    );
  },
);

ControlButtonFrame.displayName = 'ControlButtonFrame';

export const ControlButton = forwardRef<HTMLButtonElement, ControlButtonProps>(
  ({ onClick, disabled, loading, ...props }, ref) => {
    const [promiseState, setPromiseState] = useState<
      null | 'loading' | 'error'
    >(null);

    const doOnClick: PressableOnClickListener = useCallback(
      (event) => {
        const result = onClick(event);
        if (result instanceof Promise) {
          setPromiseState('loading');
          result.then(
            () => setPromiseState(null),
            () => setPromiseState('error'),
          );
        }
      },
      [onClick],
    );

    const { handlers, touching } = usePressable(doOnClick);

    return (
      <ControlButtonFrame
        {...props}
        ref={ref}
        disabled={disabled}
        touching={touching}
        loading={loading ?? promiseState === 'loading'}
        {...(!disabled ? handlers : {})}
      />
    );
  },
);

ControlButton.displayName = 'ControlButton';

export type CheckboxControlButtonProps = Omit<
  ControlButtonProps,
  'children' | 'icon'
> & {
  label?: string;
};

export const CheckboxControlButton = forwardRef<
  HTMLButtonElement,
  CheckboxControlButtonProps
>(({ active, label, ...props }, ref) => (
  <ControlButton {...props} ref={ref} active={active}>
    <Icon icon={active ? 'check_box' : 'check_box_outline_blank'} />
    {label}
  </ControlButton>
));

CheckboxControlButton.displayName = 'CheckboxControlButton';

export type ControlFileButtonProps = Omit<ControlButtonProps, 'onClick'> &
  Pick<ComponentPropsWithoutRef<'input'>, 'accept' | 'multiple'> & {
    onFilesSelected: (files: FileList) => Promise<void>;
  };

export const ControlFileButton = forwardRef<
  HTMLButtonElement,
  ControlFileButtonProps
>(({ onFilesSelected, accept, multiple, children, ...props }, ref) => {
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleClick = useCallback(() => {
    fileInputRef.current?.click();
  }, []);

  const handleChange = useCallback(
    (event: React.ChangeEvent<HTMLInputElement>) => {
      if (event.target.files) {
        onFilesSelected(event.target.files).finally(() => {
          // Reset the input value to allow re-selecting the same file
          // But only after promise has resolded, and so files have been read
          event.target.value = '';
        });
      }
    },
    [onFilesSelected],
  );

  return (
    <>
      <input
        ref={fileInputRef}
        type="file"
        accept={accept}
        multiple={multiple}
        style={{ display: 'none' }}
        onChange={handleChange}
      />
      <ControlButton
        title="Import spell"
        onClick={handleClick}
        ref={ref}
        {...props}
      >
        {children}
      </ControlButton>
    </>
  );
});

export type LongPressableControlButtonProps = Omit<
  ControlButtonFrameProps,
  'icon' | 'onClick' | 'touching'
> & {
  children: ReactNode;
  onPress: () => void;
  onRelease: () => void;
};

export const LongPressableControlButton = forwardRef<
  HTMLButtonElement,
  LongPressableControlButtonProps
>(({ active, disabled, onPress, onRelease, ...props }, ref) => {
  const { handlers, touching } = useLongPressable({ onPress, onRelease });

  return (
    <ControlButtonFrame
      {...props}
      ref={ref}
      active={active || touching}
      disabled={disabled}
      {...(!disabled ? handlers : {})}
    />
  );
});

LongPressableControlButton.displayName = 'LongPressableControlButton';

export type ControlButtonGroupProps = ComponentPropsWithoutRef<'div'> & {
  position?: ControlPosition;
  variant?: 'standard' | 'large' | 'table-row' | 'toolbar' | 'border';
  direction?: 'row' | 'column';
};

export const ControlButtonGroup = forwardRef<
  HTMLDivElement,
  ControlButtonGroupProps
>(
  (
    { children, className, position, variant, direction = 'row', ...props },
    ref,
  ) => (
    <div
      {...props}
      ref={ref}
      className={cn(
        'sigil-control-button-group',
        cnd(variant === 'large', 'sigil-control-button-group-variant-large'),
        cnd(
          variant === 'table-row',
          `sigil-control-button-group-variant-table-row`,
        ),
        cnd(
          variant === 'toolbar',
          'sigil-control-button-group-variant-toolbar',
        ),
        cnd(variant === 'border', 'sigil-control-button-group-variant-border'),
        cnd(direction === 'row', 'sigil-control-button-group-direction-row'),
        cnd(
          direction === 'column',
          'sigil-control-button-group-direction-column',
        ),
        clsControlPosition(position),
        className,
      )}
    >
      {children}
    </div>
  ),
);

ControlButtonGroup.displayName = 'ControlButtonGroup';

export type ControlMultiOptionButtonGroupProps<T extends string> = Omit<
  ControlButtonGroupProps,
  'value' | 'onChange'
> & {
  strings: Record<T, string>;
  value: T;
  onChange: (value: T) => void;
};

export const ControlMultiOptionButtonGroup = <T extends string>({
  strings,
  value,
  onChange,
  ...props
}: ControlMultiOptionButtonGroupProps<T>) => {
  return (
    <ControlButtonGroup {...props}>
      {(Object.entries(strings) as [T, string][]).map(([key, label]) => (
        <ControlButton
          key={key}
          onClick={() => onChange(key as T)}
          variant="group"
          active={value === key}
        >
          {label}
        </ControlButton>
      ))}
    </ControlButtonGroup>
  );
};

export type ControlEnabledDisabledButtonGroupProps = Omit<
  ControlButtonGroupProps,
  'value' | 'onChange'
> & {
  strings: {
    enabled: string;
    disabled: string;
  };
  value: boolean;
  onChange: (value: boolean) => void;
};

export const ControlEnabledDisabledButtonGroup: FC<
  ControlEnabledDisabledButtonGroupProps
> = ({ strings, value, onChange, ...props }) => {
  return (
    <ControlMultiOptionButtonGroup<'enabled' | 'disabled'>
      strings={{ enabled: strings.enabled, disabled: strings.disabled }}
      value={value ? 'enabled' : 'disabled'}
      onChange={(val) => onChange(val === 'enabled')}
      {...props}
    />
  );
};
