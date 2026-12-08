import { Link } from 'react-router-dom';
import logoImg from '../../assets/shared/mithi-circlelogo.png';
import tarsierImg from '../../assets/login/mithi-tarsier.png';
import regionalPinImg from '../../assets/shared/regional-pin.png';
import phoneImg from '../../assets/shared/phone.png';
import igImg    from '../../assets/shared/ig.png';
import fbImg    from '../../assets/shared/fb.png';

export default function Footer() {
  return (
    <footer>
      <div className="footer-columns">
        {/* About */}
        <div className="footer-about">
          <div className="footer-logo">
            <img src={logoImg} alt="" />
            <span>Mithi</span>
          </div>
          <p>Everything you need, all in one place. Browse, discover, and shop with Mithi.</p>
        </div>

        {/* About Mithi */}
        <nav aria-label="About Mithi">
          <h3 className="footer-illustrated-title">
            <span className="footer-mascot-icon">
              <img src={tarsierImg} alt="" />
            </span>
            <span>About Mithi</span>
          </h3>
          <ul className="footer-enhanced-links">
            <li><Link to="/home">About Us</Link></li>
            <li><Link to="/home">Categories</Link></li>
            <li><Link to="/profile">Sellers</Link></li>
            <li><Link to="/regional-finds">Regions</Link></li>
            <li><Link to="/vouchers">Promotions</Link></li>
            <li><Link to="/terms#terms">Terms &amp; Conditions</Link></li>
            <li><Link to="/terms#privacy">Privacy Policy</Link></li>
          </ul>
        </nav>

        {/* Customer Service */}
        <nav id="customer-service" className="customer-service-nav" aria-label="Customer service">
          <div className="customer-service-heading">
            <span className="customer-service-icon footer-mascot-icon" aria-hidden="true">
              <img src={tarsierImg} alt="" />
              <span className="footer-mascot-badge footer-mascot-badge--phone">
                <img src={phoneImg} alt="" />
              </span>
            </span>
            <div>
              <h3>Customer Service</h3>
              <p>Need a hand? We’re here for you.</p>
            </div>
          </div>
          <ul className="footer-enhanced-links">
            <li><Link to="/help-center" onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}>Help Center</Link></li>
            <li><Link to="/help-center#faq">FAQs</Link></li>
            <li><Link to="/help-center#more-help">More help</Link></li>
          </ul>
        </nav>

        {/* Address */}
        <div className="footer-address">
          <h3 className="footer-illustrated-title">
            <span className="footer-mascot-icon">
              <img src={tarsierImg} alt="" />
              <span className="footer-mascot-badge footer-mascot-badge--address">
                <img src={regionalPinImg} alt="" />
              </span>
            </span>
            <span>Address</span>
          </h3>
          <address>
            Olongapo City Sports Complex<br />
            Donor Street, East Tapinac,<br />
            Olongapo City, Zambales,<br />
            2200, Philippines
          </address>
        </div>
      </div>

      <div className="footer-bottom">
        <span>© 2026 Mithi. All Rights Reserved.</span>
        <div className="social">
          <a href="#" aria-label="Phone"><img src={phoneImg} alt="" /></a>
          <a href="#" aria-label="Instagram"><img src={igImg} alt="" /></a>
          <a href="#" aria-label="Facebook"><img src={fbImg} alt="" /></a>
        </div>
      </div>
    </footer>
  );
}
