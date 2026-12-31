import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core'

export interface YamlToken {
  kind: 'plain' | 'key' | 'string' | 'constant' | 'mark' | 'comment'
  text: string
}

const CONSTANT = /^(true|false|null|~|-?\d+(\.\d+)?)$/
const LINE = /^(\s*)(- +)?(?:([\w./-]+)(:)(?= |$))?(\s*)(.*)$/

// Splits one line of YAML into coloured pieces. It covers the plain
// key: value manifests the posts show, and nothing fancier.
export function yamlTokens(line: string): YamlToken[] {
  if (/^\s*#/.test(line)) return [{ kind: 'comment', text: line }]
  const [, indent, dash = '', key = '', colon = '', gap, value] = LINE.exec(line) ?? []
  const tokens: YamlToken[] = [
    { kind: 'plain', text: indent },
    { kind: 'mark', text: dash },
    { kind: 'key', text: key },
    { kind: 'mark', text: colon + gap },
    { kind: CONSTANT.test(value) ? 'constant' : 'string', text: value },
  ]
  return tokens.filter((token) => token.text)
}

// The colours of my VS Code theme, Between Stars. Comments are a shade lighter, to stay readable.
@Component({
  selector: 'app-yaml-code',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<pre><code>@for (line of lines(); track $index) {@for (token of line; track $index) {<span [class]="names()[token.text] ? 'tag type-' + names()[token.text] : token.kind">{{ token.text }}</span>}{{ '
' }}}</code></pre>`,
  styles: `
    :host {
      display: block;
    }
    .key {
      color: #8be9fd;
    }
    .string {
      color: #27ffd4;
    }
    .constant {
      color: #f2ff7a;
    }
    .mark {
      color: #ff79c6;
    }
    .comment {
      color: #8191c2;
    }
    .tag {
      padding: 0.1em 0.3em;
      border-radius: 3px;
      background: var(--tile);
      color: var(--tile-text);
      font-weight: 700;
    }
  `,
})
export class YamlCode {
  readonly code = input.required<string>()
  // Values to mark, each with its type, so the same name stands out in every file that uses it.
  readonly names = input<Record<string, string>>({})
  protected readonly lines = computed(() => this.code().trim().split('\n').map(yamlTokens))
}
