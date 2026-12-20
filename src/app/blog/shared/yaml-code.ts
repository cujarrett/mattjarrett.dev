import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core'

export interface YamlToken {
  kind: 'plain' | 'key' | 'string' | 'constant' | 'dash' | 'comment'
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
    { kind: 'dash', text: dash },
    { kind: 'key', text: key },
    { kind: 'plain', text: colon + gap },
    { kind: CONSTANT.test(value) ? 'constant' : 'string', text: value },
  ]
  return tokens.filter((token) => token.text)
}

// Colours come from the VS Code theme Dracula Purple.
@Component({
  selector: 'app-yaml-code',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<pre><code>@for (line of lines(); track $index) {@for (token of line; track $index) {<span [class]="token.kind">{{ token.text }}</span>}{{ '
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
    .dash {
      color: #ff79c6;
    }
    .comment {
      color: #8191c2;
    }
  `,
})
export class YamlCode {
  readonly code = input.required<string>()
  protected readonly lines = computed(() => this.code().trim().split('\n').map(yamlTokens))
}
