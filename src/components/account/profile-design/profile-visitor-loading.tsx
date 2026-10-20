import {ProfileLoadingIndicator} from "./profile-panel-states";
import styles from "./profile-visitor-loading.module.css";
export function ProfileVisitorLoading(){return <main id="main" className={styles.page} aria-busy="true"><ProfileLoadingIndicator label="Loading profile…"/></main>;}
