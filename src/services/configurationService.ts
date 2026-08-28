import { supabase, isSupabaseConfigured, testSupabaseConnection, ConnectionTestResult } from '../lib/supabase';
import { AuditLog } from '../types';

export interface SystemConfig {
  appName: string;
  version: string;
  tagline: string;
  language: string;
  timezone: string;
  currency: string;
  dateFormat: string;
  timeFormat: string;
  morningReminderTime: string;
  eveningCheckoutTime: string;
  escalationEnabled: boolean;
  lastUpdated?: string;
  updatedBy?: string;
}

export const DEFAULT_SYSTEM_CONFIG: SystemConfig = {
  appName: 'BeeAng Project Management',
  version: '1.0.0',
  tagline: 'Project Command Center',
  language: 'Bahasa Indonesia',
  timezone: 'Asia/Jakarta',
  currency: 'IDR',
  dateFormat: 'DD/MM/YYYY',
  timeFormat: '24 Hour',
  morningReminderTime: '08:00',
  eveningCheckoutTime: '17:00',
  escalationEnabled: true,
};

export const configurationService = {
  async fetchSystemConfig(): Promise<SystemConfig> {
    const savedLocal = typeof window !== 'undefined' ? localStorage.getItem('beeang_system_config_v1') : null;
    let currentConfig = savedLocal ? JSON.parse(savedLocal) : DEFAULT_SYSTEM_CONFIG;

    if (!isSupabaseConfigured()) {
      return currentConfig;
    }

    try {
      const { data, error } = await supabase
        .from('system_configurations')
        .select('*');

      if (!error && data && data.length > 0) {
        data.forEach((row: any) => {
          if (row.config_key === 'app_info' && row.config_value) {
            currentConfig.appName = row.config_value.name || currentConfig.appName;
            currentConfig.version = row.config_value.version || currentConfig.version;
            currentConfig.tagline = row.config_value.tagline || currentConfig.tagline;
          }
          if (row.config_key === 'locale_settings' && row.config_value) {
            currentConfig.language = row.config_value.language || currentConfig.language;
            currentConfig.timezone = row.config_value.timezone || currentConfig.timezone;
            currentConfig.currency = row.config_value.currency || currentConfig.currency;
            currentConfig.dateFormat = row.config_value.dateFormat || currentConfig.dateFormat;
            currentConfig.timeFormat = row.config_value.timeFormat || currentConfig.timeFormat;
          }
          if (row.config_key === 'scheduler_settings' && row.config_value) {
            currentConfig.morningReminderTime = row.config_value.morningReminderTime || currentConfig.morningReminderTime;
            currentConfig.eveningCheckoutTime = row.config_value.eveningCheckoutTime || currentConfig.eveningCheckoutTime;
            currentConfig.escalationEnabled = row.config_value.escalationEnabled ?? currentConfig.escalationEnabled;
          }
        });
      }
      return currentConfig;
    } catch {
      return currentConfig;
    }
  },

  async updateSystemConfig(config: SystemConfig, updatedByUserId?: string): Promise<void> {
    if (typeof window !== 'undefined') {
      localStorage.setItem('beeang_system_config_v1', JSON.stringify(config));
    }

    if (isSupabaseConfigured()) {
      try {
        await supabase.from('system_configurations').upsert([
          {
            config_key: 'app_info',
            config_value: { name: config.appName, version: config.version, tagline: config.tagline },
            description: 'Application General Info',
            updated_by: updatedByUserId || null,
            updated_at: new Date().toISOString(),
          },
          {
            config_key: 'locale_settings',
            config_value: {
              language: config.language,
              timezone: config.timezone,
              currency: config.currency,
              dateFormat: config.dateFormat,
              timeFormat: config.timeFormat,
            },
            description: 'Default Localization',
            updated_by: updatedByUserId || null,
            updated_at: new Date().toISOString(),
          },
          {
            config_key: 'scheduler_settings',
            config_value: {
              morningReminderTime: config.morningReminderTime,
              eveningCheckoutTime: config.eveningCheckoutTime,
              escalationEnabled: config.escalationEnabled,
            },
            description: 'Daily Automation Timers',
            updated_by: updatedByUserId || null,
            updated_at: new Date().toISOString(),
          }
        ], { onConflict: 'config_key' });
      } catch (e) {
        console.error('Error saving system configuration in Supabase:', e);
      }
    }
  },

  async logActivity(log: Partial<AuditLog>): Promise<void> {
    if (isSupabaseConfigured()) {
      try {
        await supabase.from('activity_logs').insert({
          user_id: log.userId,
          action_type: log.actionType,
          target_type: log.targetType,
          target_id: log.targetId,
          target_name: log.targetName,
          details: log.details,
          previous_value: log.previousValue,
          new_value: log.newValue,
        });
      } catch (e) {
        console.error('Error logging activity to Supabase:', e);
      }
    }
  },

  async testConnection(customUrl?: string, customKey?: string): Promise<ConnectionTestResult> {
    return await testSupabaseConnection(customUrl, customKey);
  }
};
