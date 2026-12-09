import { Link } from 'react-router-dom';
import Icon from './Icon';
import logoMark from '../../seller/images/mithi-circle-logo.png';

export default function AppHeader({
  center,
  home,
  fixed,
  label = 'Seller Center',
  helpText = 'Need help?',
  helpHref = 'mailto:sellers@mithi.ph',
}) {
  return (
    <header className={`app-header${fixed ? ' is-fixed' : ''}`}>
      <div className="app-header-inner">
        <Link to={home} className="app-header-home" aria-label={`Mithi ${label} home`}>
          <span className="logo">
            <span className="logo-brand">
              <img className="logo-mark" src={logoMark} alt="" aria-hidden="true" width="64" height="64" />
              <span className="logo-name">Mithi</span>
            </span>
            <span className="logo-divider" aria-hidden="true"></span>
            <span className="logo-label">{label}</span>
          </span>
        </Link>
        {center && <p className="app-header-center">{center}</p>}
        <a className="app-header-help" href={helpHref}>
          {helpText}<Icon name="arrow-up-right" />
        </a>
      </div>
    </header>
  );
}
