import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { ConfigProvider } from 'antd';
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
    <DesignProvider config={design}>
      {/* The X of a side panel sits at the right end of its head, as in a dialog, so the title starts on the content edge. */}
      <ConfigProvider drawer={{ closable: { placement: 'end' } }}>
        <DemoLoginGate>
          <HashRouter>
            <StoreProvider>
              <App />
            </StoreProvider>
          </HashRouter>
        </DemoLoginGate>
      </ConfigProvider>
    </DesignProvider>
  </StrictMode>,
);
