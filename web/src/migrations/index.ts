import * as migration_20261118_161446_initial from './20261118_161446_initial';
import * as migration_20261119_174010_users_admin_default_no_scheduling from './20261119_174010_users_admin_default_no_scheduling';
import * as migration_20261203_170341_case_study_banner_autoplay from './20261203_170341_case_study_banner_autoplay';
import * as migration_20261204_045256_footer_style_short_labels from './20261204_045256_footer_style_short_labels';
import * as migration_20261218_040212_form_submissions_cv_file from './20261218_040212_form_submissions_cv_file';
import * as migration_20261218_043249_form_spam_check from './20261218_043249_form_spam_check';
import * as migration_20261218_062523_recaptcha_keys_in_cms from './20261218_062523_recaptcha_keys_in_cms';
import * as migration_20261228_044736_case_film_cover_image_label from './20261228_044736_case_film_cover_image_label';

export const migrations = [
  {
    up: migration_20261118_161446_initial.up,
    down: migration_20261118_161446_initial.down,
    name: '20261118_161446_initial',
  },
  {
    up: migration_20261119_174010_users_admin_default_no_scheduling.up,
    down: migration_20261119_174010_users_admin_default_no_scheduling.down,
    name: '20261119_174010_users_admin_default_no_scheduling',
  },
  {
    up: migration_20261203_170341_case_study_banner_autoplay.up,
    down: migration_20261203_170341_case_study_banner_autoplay.down,
    name: '20261203_170341_case_study_banner_autoplay',
  },
  {
    up: migration_20261204_045256_footer_style_short_labels.up,
    down: migration_20261204_045256_footer_style_short_labels.down,
    name: '20261204_045256_footer_style_short_labels',
  },
  {
    up: migration_20261218_040212_form_submissions_cv_file.up,
    down: migration_20261218_040212_form_submissions_cv_file.down,
    name: '20261218_040212_form_submissions_cv_file',
  },
  {
    up: migration_20261218_043249_form_spam_check.up,
    down: migration_20261218_043249_form_spam_check.down,
    name: '20261218_043249_form_spam_check',
  },
  {
    up: migration_20261218_062523_recaptcha_keys_in_cms.up,
    down: migration_20261218_062523_recaptcha_keys_in_cms.down,
    name: '20261218_062523_recaptcha_keys_in_cms',
  },
  {
    up: migration_20261228_044736_case_film_cover_image_label.up,
    down: migration_20261228_044736_case_film_cover_image_label.down,
    name: '20261228_044736_case_film_cover_image_label'
  },
];
