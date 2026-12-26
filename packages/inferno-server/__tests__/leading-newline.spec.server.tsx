import {
  renderToString,
  streamAsString,
  streamQueueAsString,
} from 'inferno-server';
import { Fragment } from 'inferno';
import concatStream from 'concat-stream';

function readStream(stream): Promise<string> {
  return new Promise((resolve, reject) => {
    stream.on('error', reject);
    stream.pipe(
      concatStream(function (buffer) {
        resolve(buffer.toString('utf-8'));
      }),
    );
  });
}

// Content of the element after the HTML parser has read it
function parseContent(html: string): string {
  const container = document.createElement('div');

  container.innerHTML = html;

  return (container.firstChild as HTMLTextAreaElement | HTMLPreElement)
    .textContent as string;
}

describe('SSR leading newline in <textarea> and <pre>', () => {
  const cases = [
    ['textarea value', () => <textarea value={'\nfoo'} />, '\nfoo'],
    [
      'textarea defaultValue',
      () => <textarea defaultValue={'\n\nfoo'} />,
      '\n\nfoo',
    ],
    ['textarea CRLF value', () => <textarea value={'\r\nfoo'} />, '\nfoo'],
    ['textarea without newline', () => <textarea value="foo" />, 'foo'],
    ['pre text', () => <pre>{'\nfoo'}</pre>, '\nfoo'],
    [
      'pre several children',
      () => (
        <pre>
          {'\nfoo'}
          <b>bar</b>
        </pre>
      ),
      '\nfoobar',
    ],
    [
      'pre fragment',
      () => (
        <pre>
          <>
            {'\nfoo'}
            <b>bar</b>
          </>
        </pre>
      ),
      '\nfoobar',
    ],
    [
      'pre innerHTML',
      () => <pre dangerouslySetInnerHTML={{ __html: '\nfoo' }} />,
      '\nfoo',
    ],
    ['pre without newline', () => <pre>foo</pre>, 'foo'],
  ] as const;

  for (const [name, getVNode, expected] of cases) {
    it(`renderToString keeps the content of ${name}`, () => {
      expect(parseContent(renderToString(getVNode()))).toBe(expected);
    });

    it(`streamAsString keeps the content of ${name}`, async () => {
      const html = await readStream(streamAsString(getVNode()));

      expect(parseContent(html)).toBe(expected);
    });

    it(`streamQueueAsString keeps the content of ${name}`, async () => {
      const html = await readStream(streamQueueAsString(getVNode()));

      expect(parseContent(html)).toBe(expected);
    });
  }
});
