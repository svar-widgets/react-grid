import type {
  FC,
  ComponentProps,
  ReactNode,
  ForwardRefExoticComponent,
  RefAttributes,
} from 'react';
import {
  ContextMenu as BaseContextMenu,
  ActionMenu as BaseActionMenu,
} from '@svar-ui/react-menu';
import { Toolbar as BaseToolbar } from '@svar-ui/react-toolbar';
import { Tooltip as BaseTooltip } from '@svar-ui/react-core';

import type { TID } from '@svar-ui/lib-state';
import type {
  IColumn,
  IRow,
  IApi,
  ISizeConfig,
  TMethodsConfig,
  IConfig,
  TEditorType,
  TEditorConfig,
  IColumnEditor,
  IHeaderCell,
} from '@svar-ui/grid-store';

export * from '@svar-ui/grid-store';

// the action that custom cells and editors send up through onAction
export interface ICellAction {
  action?: any;
  data?: { [key: string]: any };
}

export interface IColumnEditorConfig extends IColumnEditor {
  config?: IColumnEditor['config'] & {
    cell?: FC<{
      data: any;
      onAction: (ev: ICellAction) => void;
    }>;
  };
}

// returns the editor for the cell, or null when the cell is not editable
export type TEditorHandlerConfig = (
  row?: IRow,
  column?: IColumn,
) => TEditorType | IColumnEditorConfig | null;

// API shared with inner components and custom cells through the "grid-store" context
export type IInnerApi = Pick<
  IApi,
  'exec' | 'getState' | 'getReactiveState' | 'getRow'
>;

// the columns that reach cells always have an id
type TCellColumn = IColumn & { id: TID };

export interface ICellProps {
  api: IInnerApi;
  row: IRow;
  column: TCellColumn;
  onAction: (ev: ICellAction) => void;
}

export interface IHeaderCellProps {
  api: IInnerApi;
  row: number;
  column: TCellColumn;
  cell: Omit<IHeaderCell, 'cell'>;
  onAction: (ev: ICellAction) => void;
}

export interface IHeaderCellConfig extends IHeaderCell {
  cell?: FC<IHeaderCellProps>;
}

export type TColumnHeaderConfig =
  | string
  | IHeaderCellConfig
  | (string | IHeaderCellConfig)[];

export interface IColumnConfig
  extends Omit<
    IColumn,
    'left' | 'right' | 'fixed' | 'optionsMap' | 'header' | 'footer'
  > {
  cell?: FC<ICellProps>;
  editor?: TEditorType | IColumnEditorConfig | TEditorHandlerConfig;
  header?: TColumnHeaderConfig;
  footer?: TColumnHeaderConfig;
}

export declare const Grid: ForwardRefExoticComponent<
  {
    rowStyle?: (row: any) => string;
    columnStyle?: (column: IColumn) => string;
    cellStyle?: (row: any, column: IColumn) => string;
    multiselect?: boolean;
    autoConfig?: boolean | IColumnConfig;
    header?: boolean;
    footer?: boolean;
    reorder?: boolean;
    draggableRows?: boolean | ((row: IRow) => boolean);
    autoRowHeight?: boolean;
    responsive?: {
      [key: string]: {
        sizes?: ISizeConfig;
        columns?: IColumnConfig[];
      };
    };
    init?: (api: IApi) => void;

    overlay?: string | FC;
    columns: IColumnConfig[];
    resizeRow?: boolean;
    hotkeys?:
      | false
      | { [key: string]: ((e?: KeyboardEvent) => void) | boolean };
  } & IConfig &
    GridActions<TMethodsConfig> &
    RefAttributes<IApi>
>;

export declare const HeaderMenu: FC<{
  columns?: { [key: string]: boolean };
  api?: IApi;
  children?: ReactNode;
}>;

export declare const ColumnMenu: FC<
  ComponentProps<typeof BaseActionMenu> & {
    api?: IApi;
    columns?: { [key: string]: boolean } | null;
  }
>;

export declare const ContextMenu: FC<
  ComponentProps<typeof BaseContextMenu> & {
    api?: IApi;
  }
>;

export declare const Toolbar: FC<
  ComponentProps<typeof BaseToolbar> & {
    api?: IApi;
  }
>;

export declare const Tooltip: FC<
  Omit<ComponentProps<typeof BaseTooltip>, 'content'> & {
    content?: FC<{
      data: {
        row: IRow;
        column: IColumn;
      };
    }>;
    api?: IApi;
  }
>;

export declare const Material: FC<{
  fonts?: boolean;
  children?: ReactNode;
}>;

export declare const Willow: FC<{
  fonts?: boolean;
  children?: ReactNode;
}>;

export declare const WillowDark: FC<{
  fonts?: boolean;
  children?: ReactNode;
}>;

// props the grid passes to inline editors, the built-in ones and registered ones
export interface IInlineEditorProps {
  editor: TEditorConfig;
  onSave: (ignoreFocus?: boolean) => void;
  // any truthy value, the click event included, keeps the focus off the cell
  onCancel: (ignoreFocus?: boolean | Event) => void;
  onApply: (value: any) => void;
  onAction: (ev: ICellAction) => void;
}

export declare function registerInlineEditor(
  type: string,
  component: FC<IInlineEditorProps>,
): void;

/* get component events from store actions*/
type RemoveHyphen<S extends string> = S extends `${infer Head}-${infer Tail}`
  ? `${Head}${RemoveHyphen<Tail>}`
  : S;

type EventName<K extends string> = `on${RemoveHyphen<K>}`;

export type GridActions<T extends Record<string, any> = TMethodsConfig> = {
  [K in keyof T as EventName<K & string>]?: (ev: T[K]) => void;
} & {
  [key: `on${string}`]: ((ev?: any) => void) | undefined;
};
