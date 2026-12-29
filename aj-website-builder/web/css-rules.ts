import { i18n } from './i18n/index.ts';
import type { Root, Rule, AtRule, Declaration, ChildNode } from 'postcss';
import parse from 'postcss/lib/parse';

export interface ParsedRules {
  root: Root;
  rules: { rule: Rule; context: string }[];
}

export function readRules(source: string): ParsedRules {
  const root: Root = parse(source) as Root;
  const rules: { rule: Rule; context: string }[] = [];

  root.walkRules((rule): void => {
    const context: string[] = [];
    for (
      let parent: Rule['parent'] = rule.parent;
      parent?.type === 'rule' || parent?.type === 'atrule';
      parent = parent.parent
    ) {
      if (parent.type === 'rule' || /keyframes$/i.test(parent.name)) return;
      context.unshift('@' + parent.name + ' ' + parent.params);
    }
    rules.push({ rule, context: context.join(' · ') });
  });

  return { root, rules };
}

export function setDeclaration(rule: Rule, property: string, value: string, existing?: Declaration): void {
  const parsed: Root = parse('a { ' + property + ': ' + value + ' }') as Root;

  if (parsed.first?.type !== 'rule') throw Error(i18n('css.invalidDeclaration', '请输入有效声明'));

  const decl: ChildNode | undefined = parsed.first.first;

  if (
    parsed.nodes.length !== 1 ||
    parsed.first.nodes.length !== 1 ||
    decl?.type !== 'decl' ||
    decl.prop !== property ||
    !decl.value
  )
    throw Error(i18n('css.single', '请输入单条有效声明'));

  const key: string = property.startsWith('--') ? property : property.toLowerCase();

  const target: ChildNode | undefined =
    existing ||
    rule.nodes.findLast(
      (item) =>
        item.type === 'decl' && (item.prop.startsWith('--') ? item.prop : item.prop.toLowerCase()) === key
    );

  if (target?.type === 'decl') {
    target.value = decl.value;
    target.important = decl.important;
  } else
    rule.append({
      prop: property,
      value: decl.value,
      important: decl.important,
    });
}

export function addRule(root: Root, selector: string, media = ''): void {
  const parsed: Root = parse(selector + ' {\n}') as Root;

  if (parsed.nodes.length !== 1 || parsed.first?.type !== 'rule' || parsed.first.nodes.length)
    throw Error(i18n('css.selectorFormat', '选择器格式有误'));
  let node: Rule | AtRule = parsed.first;

  if (media) {
    const wrapper: Root = parse('@media ' + media + ' {\n}') as Root;
    if (
      wrapper.nodes.length !== 1 ||
      wrapper.first?.type !== 'atrule' ||
      wrapper.first.nodes?.length !== 0 ||
      wrapper.first.params !== media
    )
      throw Error(i18n('css.mediaFormat', '媒体条件格式有误'));
    node.raws.before = '\n  ';
    wrapper.first.append(node);
    node = wrapper.first;
  }

  node.raws.before = root.nodes.length ? '\n\n' : '';
  root.append(node);
}
