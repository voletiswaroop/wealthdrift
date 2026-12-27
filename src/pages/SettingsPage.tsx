import { useState } from 'react';
import { Check, Cloud, Database, ShieldCheck, Moon, Sun, Smartphone } from 'lucide-react';
import { readAppearance, saveAppearance, type Appearance } from '../utils/appearance';

export default function SettingsPage() {
  const [cloud, setCloud] = useState(localStorage.getItem('wf-backup-target') === 'cloud');
  const [sync, setSync] = useState(localStorage.getItem('wf-sync') !== 'off');
  const [appearance, setAppearance] = useState<Appearance>(readAppearance());

  const toggle = (key: string, value: boolean, set: (value: boolean) => void) => {
    set(value);
    localStorage.setItem(key, value ? 'on' : 'off');
  };
  const selectBackupDestination = (enableCloudBackup: boolean) => {
    setCloud(enableCloudBackup);
    localStorage.setItem('wf-backup-target', enableCloudBackup ? 'cloud' : 'local');
    localStorage.setItem('wf-auto-backup', enableCloudBackup ? 'on' : 'off');
  };

  return (
    <>
      <div className="page-title">
        <div>
          <span className="eyebrow">YOUR PREFERENCES</span>
          <h1>Settings</h1>
          <p>Manage your backup and local app preferences.</p>
        </div>
        <span className="privacy-pill">
          <ShieldCheck size={15} /> Private on this device
        </span>
      </div>

      <section className="panel settings-panel appearance-panel">
        <h2>
          <Sun size={18} /> Appearance
        </h2>
        <p>Choose how Wealthdrift looks on this device.</p>
        <div className="appearance-choice" role="group" aria-label="App appearance">
          {(
            [
              ['light', 'Light mode', Sun],
              ['dark', 'Dark mode', Moon],
              ['system', 'Follow mobile mode', Smartphone],
            ] as const
          ).map(([value, label, Icon]) => (
            <button
              key={value}
              type="button"
              className={appearance === value ? 'selected' : ''}
              aria-pressed={appearance === value}
              onClick={() => {
                setAppearance(value);
                saveAppearance(value);
              }}
            >
              <Icon size={18} />
              <span>{label}</span>
            </button>
          ))}
        </div>
      </section>

      <section className="panel settings-panel">
        <h2>
          <Cloud size={18} /> Backup destination
        </h2>
        <div className="backup-choice" role="group" aria-label="Backup destination">
          <button
            className={cloud ? 'selected' : ''}
            aria-pressed={cloud}
            onClick={() => selectBackupDestination(true)}
          >
            <Cloud /> Cloud backup
          </button>
          <button
            className={!cloud ? 'selected' : ''}
            aria-pressed={!cloud}
            onClick={() => selectBackupDestination(false)}
          >
            <Database /> This device
          </button>
        </div>
        <div className="setting-row">
          <div>
            <b>Automatic backup</b>
            <small id="automatic-backup-status">
              {cloud
                ? 'Cloud backup is selected. Server connection is not configured yet.'
                : 'Your data remains in local browser storage.'}
            </small>
          </div>
          <button
            className={`switch ${cloud ? 'on' : ''}`}
            role="switch"
            aria-checked={cloud}
            aria-label="Enable automatic cloud backup"
            aria-describedby="automatic-backup-status"
            onClick={() => selectBackupDestination(!cloud)}
          >
            <i />
          </button>
        </div>
      </section>

      <section className="panel settings-panel">
        <h2>
          <Database size={18} /> Offline data
        </h2>
        <p>Transactions are saved in IndexedDB for this browser profile.</p>
        <div className="setting-row">
          <div>
            <b>Offline mode and local persistence</b>
            <small>Keep the local ledger available without a connection.</small>
          </div>
          <button
            className={`switch ${sync ? 'on' : ''}`}
            aria-label="Toggle offline data"
            onClick={() => toggle('wf-sync', !sync, setSync)}
          >
            <i />
          </button>
        </div>
        <div className="setting-row">
          <div>
            <b>AI categorization</b>
            <small>Unavailable in this build; no AI categorization service is connected.</small>
          </div>
        </div>
      </section>

      <div className="settings-foot">
        <Check size={15} /> App preferences are stored in this browser.
      </div>
    </>
  );
}
