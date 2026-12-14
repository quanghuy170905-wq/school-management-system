import { useNavigate } from "react-router-dom";
import { useAuth } from "../../app/AuthContext";
import QueryStateView from "./QueryStateView";
export default function QueryState(props) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const home = () =>
    navigate(user?.role === "PARENT" ? "/parent/students" : "/teacher/classes");
  async function switchAccount() {
    if (
      !window.dispatchEvent(
        new Event("academic:before-logout", { cancelable: true }),
      )
    )
      return;
    try {
      await logout();
      navigate("/login");
    } catch {
      props.retry?.();
    }
  }
  return (
    <QueryStateView
      {...props}
      user={user}
      onGoHome={props.onAccessLost || home}
      onSwitchAccount={switchAccount}
    />
  );
}
