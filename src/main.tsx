import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App as AntApp, ConfigProvider } from 'antd';
import enGB from 'antd/locale/en_GB';
import { aptviseTheme } from './theme/aptvise';
import { KybProvider } from './state';
import App from './App';
import './theme/motion.css';
import './styles.css';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ConfigProvider
      theme={aptviseTheme}
      locale={enGB}
      // Figma Form Item Label: the red * sits after the label
      form={{ requiredMark: (label, { required }) => <>{label}{required && <span className="required-mark">*</span>}</> }}
    >
      <AntApp notification={{ placement: 'bottomLeft' }}>
        <KybProvider>
          <App />
        </KybProvider>
      </AntApp>
    </ConfigProvider>
  </StrictMode>,
);
