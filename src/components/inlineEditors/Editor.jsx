import { useCallback, useContext, useEffect, useMemo, useRef } from 'react';
import storeContext from '../../context';
import { useStore } from '@svar-ui/lib-react';
import { getStyle } from '../../helpers/columnWidth';
import { editors } from './editors';
import { getValue } from '@svar-ui/grid-store';
import { isSame } from '@svar-ui/lib-state';
import './Editor.css';

export default function Editor({ column, row }) {
  const api = useContext(storeContext);
  const editor = useStore(api, 'editor');

  const closeEditor = useCallback(
    (ignore, cell) => {
      api.exec('close-editor', { ignore });
      if (cell) {
        api.exec('focus-cell', {
          ...cell,
          eventSource: 'click',
        });
      }
    },
    [api],
  );

  // ignoreFocus can be a flag or the click event that closed the editor
  const getCell = useCallback(
    (ignoreFocus) => {
      const current = api.getState().editor;
      return ignoreFocus || !current
        ? null
        : { row: current.id, column: current.column };
    },
    [api],
  );

  // read through a ref: a new save would re-register click-outside listeners,
  // and the ones registered during a click ignore it
  const cellRef = useRef(null);
  cellRef.current = { row, column };

  const save = useCallback(
    (ignoreFocus) => {
      const current = api.getState().editor;
      if (!current) return;
      const { row, column } = cellRef.current;
      const cell = getCell(ignoreFocus);
      const isSameValue = isSame(getValue(row, column), current.value);
      closeEditor(isSameValue, cell);
    },
    [api, getCell, closeEditor],
  );

  const cancel = useCallback(
    (ignoreFocus) => {
      if (!api.getState().editor) return;
      const cell = getCell(ignoreFocus);
      closeEditor(true, cell);
    },
    [api, getCell, closeEditor],
  );

  const updateValue = useCallback(
    (value) => {
      api.exec('editor', { value });
    },
    [api],
  );

  const keyHandler = useCallback(
    (ev) => {
      if (ev.key === 'Enter' && editor) {
        if (column.editor.type === 'multiselect') {
          updateValue(editor.value);
        } else {
          cancel();
        }
      }
    },
    [editor, column.editor, cancel, updateValue],
  );

  const computedStyle = useMemo(
    () =>
      getStyle(
        column.width,
        column.flexgrow,
        column.fixed,
        column.left,
        column.right,
      ),
    [column.width, column.flexgrow, column.fixed, column.left, column.right],
  );

  // not memoized: an editor handler can depend on data outside of the grid
  let config = column.editor;
  if (typeof config === 'function') config = config(row, column);
  const type = typeof config === 'string' ? config : config?.type;
  const Component = type ? editors[type] : null;

  useEffect(() => {
    if (!Component && editor) {
      api.exec('close-editor', { ignore: true });
    }
  }, [api, Component, editor]);

  const rootRef = useRef(null);

  useEffect(() => {
    if (!rootRef.current) return;
    if (typeof computedStyle === 'string') {
      rootRef.current.setAttribute('style', computedStyle);
    }
  }, [computedStyle]);

  const role = typeof row.$parent !== 'undefined' ? 'gridcell' : 'cell';
  const ariaReadonly =
    typeof row.$parent !== 'undefined'
      ? column.editor
        ? false
        : true
      : undefined;

  return (
    <div
      className="wx-8l724t2g wx-cell wx-editor"
      ref={rootRef}
      style={
        typeof computedStyle === 'object' && computedStyle !== null
          ? computedStyle
          : undefined
      }
      role={role}
      aria-readonly={ariaReadonly}
      tabIndex={-1}
      onKeyDown={keyHandler}
    >
      {Component ? (
        <Component
          editor={editor}
          onSave={save}
          onApply={updateValue}
          onCancel={cancel}
          onAction={({ action, data }) => api.exec(action, data)}
        />
      ) : null}
    </div>
  );
}
