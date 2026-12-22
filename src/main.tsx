import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { HashRouter } from 'react-router';
import 'antd/dist/reset.css';
import './design/base/styles.css';
import { design } from './design/design.config';
import { DesignProvider } from './design/base/components/DesignProvider';
import './app.css';
import { StoreProvider } from './store';
import App from './App';
import { DemoLoginGate } from './demo-login/DemoLoginGate';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <DemoLoginGate>
      <DesignProvider config={design}>
        <HashRouter>
          <StoreProvider>
            <App />
          </StoreProvider>
        </HashRouter>
      </DesignProvider>
    </DemoLoginGate>
  </StrictMode>,
);
