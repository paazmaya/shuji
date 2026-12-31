declare module 'optionator' {
  interface OptionDefinition {
    option: string;
    alias?: string;
    type: string;
    default?: boolean | string;
    description?: string;
  }

  interface Configuration {
    prepend?: string;
    append?: string;
    options: OptionDefinition[];
  }

  interface Parser {
    parse(argv: readonly string[]): unknown;
    generateHelp(): string;
  }

  export default function optionator(configuration: Configuration): Parser;
}
