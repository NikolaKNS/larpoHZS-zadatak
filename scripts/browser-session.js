// Open a seeded account on the temporary test server without adding a web login shortcut.
async function openAs(page, url, key) {
  const response = await page.request.post(new URL('/api/auth', url).href, {
    data: { action: 'demo', key },
    failOnStatusCode: true,
  });
  const { token, me } = await response.json();
  await page.goto(url);
  await page.evaluate(
    (session) => sessionStorage.setItem('korak.session', JSON.stringify(session)),
    { token, account: { ...me, demo: true } },
  );
  await page.reload();
}

module.exports = { openAs };
