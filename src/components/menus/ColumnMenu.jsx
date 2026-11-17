import { useContext, useEffect, useMemo, useState } from 'react';
import { ActionMenu, registerMenuItem } from '@svar-ui/react-menu';
import { context } from '@svar-ui/react-core';
import { useStoreLater } from '@svar-ui/lib-react';
import {
  defaultColumnMenuOptions,
  assignChecks,
  handleAction,
} from '@svar-ui/grid-store';
import HeaderMenuItem from './HeaderMenuItem.jsx';
import { columnMenu as columnMenuContext } from '../../context';

import { locale } from '@svar-ui/lib-dom';
import { en } from '@svar-ui/grid-locales';

function getLabel(col) {
  for (let i = col.header.length - 1; i >= 0; i--) {
    const text = col.header[i].text;
    if (text) return text;
  }
  return col.id;
}

function ColumnMenu({
  api,
  options = defaultColumnMenuOptions,
  at = 'point',
  columns = null,
  resolver,
  children,
  onClick,
}) {
  useEffect(() => {
    registerMenuItem('columns-submenu', HeaderMenuItem);
  }, []);

  const i18n = useContext(context.i18n);
  const _ = useMemo(
    () => (i18n ? i18n.getGroup('grid') : locale(en).getGroup('grid')),
    [i18n],
  );

  // applyLocale mutates option text in place; it is only ever applied to the
  // fresh copies produced by assignChecks, so source options stay untouched
  function applyLocale(options) {
    options.forEach((op) => {
      if (op.text) op.text = _(op.text);
      if (op.subtext) op.subtext = _(op.subtext);
      if (op.data) {
        applyLocale(op.data);
      }
    });
  }

  const [columnId, setColumnId] = useState(undefined);

  const sortMarks = useStoreLater(api, 'sortMarks');
  const split = useStoreLater(api, 'split');
  const _columns = useStoreLater(api, '_columns');

  const menuContextValue = useMemo(() => ({ menuColumns: columns }), [columns]);

  function open(id) {
    setColumnId(id);
    return id;
  }

  const handleClicks = (ev) => {
    const option = ev.action;
    if (option) {
      if (option.comp === 'columns-submenu') {
        handleAction(api, 'hide-column', option.id);
      } else {
        handleAction(api, option.id, columnId);
      }
    }
    onClick && onClick(ev);
  };

  const normalizedOptions = useMemo(() => {
    const filtered = filterItems(options || []);
    const submenuIdx = filtered.findIndex((opt) => opt.id === 'show-columns');
    if (submenuIdx !== -1) {
      filtered[submenuIdx] = {
        ...filtered[submenuIdx],
        data: (_columns || []).map((c) => ({
          id: c.id,
          text: getLabel(c),
          type: 'columns-submenu',
          hidden: c.hidden,
        })),
      };
    }

    const normalized = assignChecks(filtered);
    applyLocale(normalized);
    return normalized;
  }, [options, sortMarks, columnId, _columns, _]);

  const finalOptions = useMemo(() => {
    const opts = [];
    if (columnId) {
      normalizedOptions.forEach((item) => {
        if (!item.isDisabled || !_columns) {
          opts.push(item);
          return;
        }
        const disabled = item.isDisabled(columnId, _columns, split);
        opts.push({
          ...item,
          disabled,
        });
      });
    }
    return opts;
  }, [normalizedOptions, columnId, _columns, split]);

  // always returns a new array, so the caller-provided options are not mutated
  function filterItems(items) {
    const sortOrder = sortMarks?.[columnId]?.order;
    if (!sortOrder) return [...items];

    return items.filter((item) => {
      if (item.id === 'sort-column:asc' && sortOrder === 'asc') return false;
      if (item.id === 'sort-column:desc' && sortOrder === 'desc') return false;
      return true;
    });
  }

  const resolverProp = resolver !== undefined ? resolver : open;

  return (
    <columnMenuContext.Provider value={menuContextValue}>
      <ActionMenu
        dataKey="columnId"
        options={finalOptions}
        at={at}
        resolver={resolverProp}
        onClick={handleClicks}
      >
        {children}
      </ActionMenu>
    </columnMenuContext.Provider>
  );
}

export default ColumnMenu;
