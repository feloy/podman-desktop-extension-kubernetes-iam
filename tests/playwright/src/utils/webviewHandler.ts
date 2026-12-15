/**********************************************************************
 * Copyright (C) 2026 Red Hat, Inc.
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 * http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 *
 * SPDX-License-Identifier: Apache-2.0
 ***********************************************************************/

import type { Page } from '@playwright/test';
import type { NavigationBar, Runner } from '@podman-desktop/tests-playwright';
import { expect as playExpect } from '@podman-desktop/tests-playwright';

export async function handleWebview(runner: Runner, page: Page, navigationBar: NavigationBar): Promise<[Page, Page]> {
  const NAVBAR_EXTENSION_LABEL: string = 'Kubernetes IAM';
  const PAGE_BODY_LABEL: string = `Webview ${NAVBAR_EXTENSION_LABEL}`;

  const navButton = navigationBar.navigationLocator.getByRole('link', {
    name: NAVBAR_EXTENSION_LABEL,
    exact: true,
  });
  await playExpect(navButton).toBeEnabled();
  await navButton.click();

  const webView = page.getByRole('document', { name: PAGE_BODY_LABEL, exact: true });
  await playExpect(webView).toBeVisible();
  await webView.focus();

  // Dashboard also creates a webview, so wait for the window that shows the IAM Users page.
  let webViewPage: Page | undefined;
  await playExpect
    .poll(
      async () => {
        for (const candidate of runner.getWindows()) {
          if (candidate === page || candidate.isClosed()) {
            continue;
          }
          if (await candidate.getByRole('heading', { name: 'Users', exact: true }).isVisible()) {
            webViewPage = candidate;
            return true;
          }
        }
        return false;
      },
      { message: 'Wait for the Kubernetes IAM Users webview', timeout: 30_000 },
    )
    .toBe(true);
  if (!webViewPage) {
    throw new Error('Kubernetes IAM webview window was not found');
  }

  return [page, webViewPage];
}
