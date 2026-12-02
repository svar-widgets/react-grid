import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './common/Index.jsx';

import { Globals, Button, Segmented } from '@svar-ui/react-core';

import Grid_Willow from '../src/themes/Willow.jsx';
import Grid_WillowDark from '../src/themes/WillowDark.jsx';
import {
  Willow as Filter_Willow,
  WillowDark as Filter_WillowDark,
} from '@svar-ui/react-filter';
import {
  Willow as Comments_Willow,
  WillowDark as Comments_WillowDark,
} from '@svar-ui/react-comments';
import { WillowIcon, WillowDarkIcon } from './assets/icons/index';

import '@svar-ui/react-core/style.css';
import '@svar-ui/react-menu/style.css';
import '@svar-ui/react-editor/style.css';
import '@svar-ui/react-toolbar/style.css';
import '@svar-ui/react-comments/style.css';
import '@svar-ui/react-tasklist/style.css';
import '@svar-ui/react-filter/style.css';

const skins = [
  {
    id: 'willow',
    label: 'Willow',
    components: [Grid_Willow, Filter_Willow, Comments_Willow],
    icon: WillowIcon,
  },
  {
    id: 'willow-dark',
    label: 'Dark',
    components: [Grid_WillowDark, Filter_WillowDark, Comments_WillowDark],
    icon: WillowDarkIcon,
  },
];

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <App
      publicName="DataGrid"
      skins={skins}
      productTag="grid"
      productLink="datagrid"
      Globals={Globals}
      Button={Button}
      Segmented={Segmented}
    />
  </React.StrictMode>,
);
