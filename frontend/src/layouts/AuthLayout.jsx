import { Outlet } from 'react-router-dom';
import ToastContainer from '../components/ToastContainer';

const AuthLayout = () => (
  <div id="app">
    <Outlet />
    <ToastContainer />
  </div>
);

export default AuthLayout;
