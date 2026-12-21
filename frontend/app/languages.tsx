export const languages = {
  java: { name: 'Java', path: 'java-programming', file: 'Main.java' },
  python: { name: 'Python', path: 'python-programming', file: 'main.py' },
  javascript: { name: 'JavaScript', path: 'javascript', file: 'main.js' },
  cpp: { name: 'C++', path: 'cpp-programming', file: 'main.cpp' },
  c: { name: 'C', path: 'c-programming', file: 'main.c' },
};
export type Language = keyof typeof languages;
export const keys = Object.keys(languages) as Language[];
export function isLanguage(value:string):value is Language {
  return Object.hasOwn(languages, value);
}
export function EditorLink({language,compact=false}:{language:Language;compact?:boolean}){
  const {name,path}=languages[language];
  return <a className="editorLink" href={`https://www.programiz.com/${path}/online-compiler/`}
    target="_blank" rel="noopener noreferrer" aria-label={`Open ${name} editor on Programiz in a new tab`}>
    {compact?name:`Open ${name} editor`} <span aria-hidden="true">↗</span>
  </a>;
}
export function Editors(){
  return <div className="editorLinks">{keys.map(key=><EditorLink key={key} language={key} compact/>)}</div>;
}
