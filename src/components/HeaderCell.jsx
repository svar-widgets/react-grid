import { useEffect, useMemo, useCallback, useRef, useContext } from 'react';
import storeContext, { columnMenu as columnMenuContext } from '../context';
import { useStore } from '@svar-ui/lib-react';
import { resize } from '../helpers/actions/resize';
import { getCssName, getStyle } from '../helpers/columnWidth';
import Filter from './inlineFilters/Filter.jsx';
import { setID, locateID } from '@svar-ui/lib-dom';
import { isColumnMenuIcon } from '@svar-ui/grid-store';
import './HeaderCell.css';

export default function HeaderCell(props) {
  const {
    cell,
    column,
    row,
    lastRow,
    sortRow,
    columnStyle,
    bodyHeight,
    hasSplit,
    deltaLeft,
    leftColumnsWidth,
    rightColumnsWidth,
    viewportWidth,
  } = props;

  const api = useContext(storeContext);
  const sortMarksValue = useStore(api, 'sortMarks');
  const scrollLeftValue = useStore(api, 'scrollLeft');

  const columnMenuStore = useContext(columnMenuContext);

  const showColumnIcon = useMemo(
    () =>
      !!columnMenuStore &&
      isColumnMenuIcon(columnMenuStore.menuColumns, column.id),
    [columnMenuStore, column.id],
  );

  const sortMark = useMemo(() => {
    return sortMarksValue ? sortMarksValue[column.id] : undefined;
  }, [sortMarksValue, column.id]);

  const startRef = useRef();

  const down = useCallback(
    (node) => {
      startRef.current = cell.flexgrow
        ? node.parentNode.clientWidth
        : cell.width;
    },
    [cell.flexgrow, cell.width],
  );

  const resizeColumn = useCallback(
    (dx, inProgress) => {
      api.exec('resize-column', {
        id: cell.id,
        width: Math.max(1, (startRef.current || 0) + dx),
        inProgress,
      });
    },
    [api, cell.id],
  );

  const move = useCallback(({ dx }) => resizeColumn(dx, true), [resizeColumn]);
  const up = useCallback(({ dx }) => resizeColumn(dx, false), [resizeColumn]);

  const sort = useCallback(
    (ev) => {
      const columnMenuId =
        showColumnIcon && locateID(ev.target, 'data-column-id');
      if (!column.sort || cell.filter || columnMenuId) return;
      let order = sortMark?.order;
      if (order) {
        order = order === 'asc' ? 'desc' : 'asc';
      }
      api.exec('sort-rows', {
        key: cell.id,
        add: ev.ctrlKey || ev.metaKey,
        order,
      });
    },
    [api, cell.id, cell.filter, column.sort, sortMark?.order, showColumnIcon],
  );

  const collapse = useCallback(
    (ev) => {
      if (ev) ev.stopPropagation();
      let source = 0;
      for (let i = 0; i < row; i++) {
        if (!column.header?.[i]?._hidden) source++;
      }
      api.exec('collapse-column', { id: cell.id, row: source });
    },
    [api, cell.id, row, column],
  );

  const toggleCollapseColumn = useCallback(
    (ev) => {
      if (ev.key === 'Enter') collapse();
    },
    [collapse],
  );

  const toggleSortColumn = useCallback(
    (ev) => {
      if (ev.key === 'Enter' && !cell.filter) sort(ev);
    },
    [sort, cell.filter],
  );

  const isCollapsed = useMemo(
    () => cell.collapsed && column?.collapsed,
    [cell.collapsed, column?.collapsed],
  );
  const isCenterColumn = useMemo(
    () => hasSplit && (column?.fixed === 0 || !column?.fixed),
    [hasSplit, column?.fixed],
  );

  const centerBounds = useMemo(() => {
    if (!hasSplit || !isCenterColumn) return { visible: false, clip: {} };

    const width = cell.width || column.width;
    const x = deltaLeft + cell.left - scrollLeftValue;
    const centerRight = viewportWidth - rightColumnsWidth;

    if (x + width <= leftColumnsWidth || x >= centerRight) {
      return { visible: false, clip: {} };
    }

    const hiddenLeft = Math.max(0, leftColumnsWidth - x);
    const hiddenRight = Math.max(0, x + width - centerRight);

    return {
      visible: true,
      clip:
        hiddenLeft || hiddenRight
          ? { clipPath: `inset(0px ${hiddenRight}px 0px ${hiddenLeft}px)` }
          : {},
    };
  }, [
    hasSplit,
    isCenterColumn,
    cell.width,
    column.width,
    cell.left,
    deltaLeft,
    scrollLeftValue,
    viewportWidth,
    rightColumnsWidth,
    leftColumnsWidth,
  ]);

  // 1) no split: all collapsed columns render with content
  // 2) split + fixed: fixed columns render with content
  // 3) split + center: only when visible in center area (clip if partially hidden)
  const showCollapsedContent = useMemo(
    () => !hasSplit || !isCenterColumn || centerBounds.visible,
    [hasSplit, isCenterColumn, centerBounds.visible],
  );

  const collapsedClip = useMemo(
    () =>
      hasSplit && isCenterColumn && centerBounds.visible
        ? centerBounds.clip
        : {},
    [hasSplit, isCenterColumn, centerBounds],
  );

  const collapsedTextStyle = useMemo(() => {
    if (!showCollapsedContent || !(bodyHeight > 0)) return {};
    const center = (cell.height ?? 0) + bodyHeight / 2;
    return { top: `${center}px`, maxHeight: `${center}px` };
  }, [showCollapsedContent, bodyHeight, cell.height]);

  const cellStyle = useMemo(
    () => ({
      ...getStyle(
        cell.width,
        cell.flexgrow,
        column.fixed,
        column.left,
        cell.right ?? column.right,
        cell.height + (isCollapsed && showCollapsedContent ? bodyHeight : 0),
      ),
      ...collapsedClip,
    }),
    [
      cell.width,
      cell.flexgrow,
      column.fixed,
      column.left,
      cell.right,
      column.right,
      cell.height,
      isCollapsed,
      showCollapsedContent,
      bodyHeight,
      collapsedClip,
    ],
  );

  const css = useMemo(
    () => getCssName(column, cell, columnStyle),
    [column, cell, columnStyle],
  );

  const getCell = useCallback(() => {
    return Object.fromEntries(
      Object.entries(cell).filter(([key]) => key !== 'cell'),
    );
  }, [cell]);

  const collapsedClassName = `wx-cell ${css} ${cell.css || ''} wx-collapsed${
    column.fixed && column.fixed.right ? ' wx-fixed-right' : ''
  }`;
  const normalClassName = [
    'wx-cell',
    css,
    cell.css || '',
    cell.filter ? 'wx-filter' : '',
    column.fixed && column.fixed.right ? 'wx-fixed-right' : '',
  ]
    .filter(Boolean)
    .join(' ');

  const gripRef = useRef(null);
  useEffect(() => {
    const node = gripRef.current;
    if (!node) return;
    const cleanup = resize(node, { down, move, up, target: 'column' });
    return () => {
      if (typeof cleanup === 'function') cleanup();
      else cleanup?.destroy?.();
    };
  }, [down, move, up]);

  if (isCollapsed) {
    if (showCollapsedContent) {
      return (
        <div
          className={'wx-RsQD74qC ' + collapsedClassName}
          style={cellStyle}
          role="button"
          aria-label={`Expand column ${cell.text || ''}`}
          aria-expanded={!cell.collapsed}
          tabIndex={0}
          onKeyDown={toggleCollapseColumn}
          onClick={collapse}
          data-header-id={setID(column.id)}
        >
          <div className="wx-RsQD74qC wx-text" style={collapsedTextStyle}>
            {cell.text || ''}
          </div>
        </div>
      );
    }
    return (
      <div
        className={'wx-RsQD74qC ' + collapsedClassName}
        style={cellStyle}
        aria-hidden="true"
        data-header-id={setID(column.id)}
      ></div>
    );
  }

  return (
    <div
      className={'wx-RsQD74qC ' + normalClassName}
      style={cellStyle}
      onClick={sort}
      data-header-id={setID(column.id)}
      tabIndex={!cell._hidden && column.sort && !cell.filter ? 0 : undefined}
      role="columnheader"
      aria-colindex={column._colindex}
      aria-colspan={cell.colspan > 1 ? cell.colspan : undefined}
      aria-rowspan={cell.rowspan > 1 ? cell.rowspan : undefined}
      aria-sort={
        !sortMark?.order || cell.filter
          ? 'none'
          : sortMark?.order === 'asc'
            ? 'ascending'
            : 'descending'
      }
      onKeyDown={toggleSortColumn}
    >
      {cell.collapsible ? (
        <div
          className="wx-RsQD74qC wx-collapse"
          role="button"
          aria-label={cell.collapsed ? 'Expand column' : 'Collapse column'}
          aria-expanded={!cell.collapsed}
          tabIndex={0}
          onKeyDown={toggleCollapseColumn}
          onClick={collapse}
        >
          <i
            className={`wx-RsQD74qC wxi-angle-${cell.collapsed ? 'down' : 'right'}`}
          ></i>
        </div>
      ) : null}

      {cell.cell ? (
        (() => {
          const CellComponent = cell.cell;
          return (
            <CellComponent
              api={api}
              cell={getCell()}
              column={column}
              row={row}
              onAction={({ action, data }) => api.exec(action, data)}
            />
          );
        })()
      ) : cell.filter ? (
        <Filter filter={cell.filter} column={column} />
      ) : (
        <div className="wx-RsQD74qC wx-text">{cell.text || ''}</div>
      )}

      {column.resize && lastRow && !cell._hidden ? (
        <div
          className="wx-RsQD74qC wx-grip"
          role="presentation"
          ref={gripRef}
        >
          <div></div>
        </div>
      ) : null}

      {sortRow && (column.sort || sortMark) ? (
        <div className="wx-RsQD74qC wx-sort">
          {sortMark ? (
            <>
              {typeof sortMark.index !== 'undefined' ? (
                <div className="wx-RsQD74qC wx-order">{sortMark.index + 1}</div>
              ) : null}
              <i
                className={`wx-RsQD74qC wxi-arrow-${sortMark.order === 'asc' ? 'up' : 'down'}`}
              ></i>
            </>
          ) : null}
        </div>
      ) : null}

      {lastRow && showColumnIcon ? (
        <div
          className="wx-RsQD74qC wx-action"
          data-column-id={setID(column.id)}
        >
          <i className="wx-RsQD74qC wxi-dots-v"></i>
        </div>
      ) : null}
    </div>
  );
}
