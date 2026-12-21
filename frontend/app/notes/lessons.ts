import type { Language } from '../languages';

export type Lesson = {
  slug:string; title:string; intro:string; code:string; output:string;
  explanation:string; question:string; answer:string;
};
const indent = (s:string,n:number)=>s.split('\n').map(line=>' '.repeat(n)+line).join('\n');
const java=(body:string, helpers='')=>
  'class Main {\n'+(helpers?indent(helpers,4)+'\n':'')+
  '    public static void main(String[] args) {\n'+indent(body,8)+'\n    }\n}';
const c=(body:string,helpers='')=>
  '#include <stdio.h>\n'+helpers+'\nint main(void) {\n'+indent(body,4)+'\n    return 0;\n}';
const cpp=(body:string,helpers='')=>
  '#include <iostream>\n'+helpers+'\nint main() {\n'+indent(body,4)+'\n    return 0;\n}';

type Example = [code:string, explanation:string];
const courses: Record<Language,Lesson[]>={java:[],python:[],javascript:[],cpp:[],c:[]};
function topic(slug:string,title:string,intro:string,output:string,question:string,answer:string,examples:Record<Language,Example>){
  for(const lang of Object.keys(examples) as Language[]){
    const [code,explanation]=examples[lang];
    courses[lang].push({slug,title,intro,code,output,question,answer,explanation});
  }
}

topic('start','Your first program',
 'Print a line of text to check that your program runs. The quotation marks tell the language where the text starts and ends.',
 'Hello, campus!', 'Make the program greet your class instead. Which part changes?',
 'Replace the words inside the quotes with Hello, class! Keep the quotes and the print instruction.',{
 java:[java('System.out.println("Hello, campus!");'),'Java starts in main. The class groups your code, and println writes one line to the console. Statements end with a semicolon.'],
 python:['print("Hello, campus!")','Python runs the lines in order. print is a built-in function. Its argument goes between parentheses.'],
 javascript:['console.log("Hello, campus!");','console.log sends a value to the console. Text in quotes is called a string. Without quotes, JavaScript tries to read identifiers.'],
 cpp:[cpp('std::cout << "Hello, campus!";'),'The iostream header provides the output stream std::cout. The << operator sends text to it. Execution starts in main.'],
 c:[c('printf("Hello, campus!");'),'The stdio.h header declares printf. Execution begins in main. Returning 0 tells the operating system the program finished successfully.']
});

topic('variables','Variables and types',
 'A variable gives a value a name. Use a whole number for a count and text for a label. Calculate the number of seats left after two students register.',
 '18','Start with 32 seats and register 7 students. How many remain?', '25. Start at 32 and subtract 7 once.',{
 java:[java('int seats = 20;\nseats -= 2;\nSystem.out.println(seats);'),'int stores whole numbers. The assignment seats -= 2 takes the current value, subtracts two and stores the new value. Use double for fractional values.'],
 python:['seats = 20\nseats -= 2\nprint(seats)','The value 20 is an int. Python binds the name seats to it without a type declaration. The second line assigns a new value.'],
 javascript:['let seats = 20;\nseats -= 2;\nconsole.log(seats);','Use let when the binding changes. A const binding cannot be reassigned. Both integers and ordinary decimals use the Number type here.'],
 cpp:[cpp('int seats = 20;\nseats -= 2;\nstd::cout << seats;'),'int declares a whole number. The initializer supplies a known value before you subtract. Reading an uninitialized local integer is unsafe.'],
 c:[c('int seats = 20;\nseats -= 2;\nprintf("%d", seats);'),'int stores a whole number. In printf, %d is a placeholder for an int. Match the format to the argument type.']
});

topic('arithmetic','Division and remainder',
 'Split 17 students into teams of five. The quotient counts full teams and the remainder counts students still waiting.',
 '3 2','What changes if you use 20 students?', 'There are 4 full teams and 0 students left. A zero remainder means the group size divides the total exactly.',{
 java:[java('int n = 17;\nSystem.out.println(n / 5 + " " + n % 5);'),'Dividing two ints drops the fractional part toward zero. The string containing a space separates the two results.'],
 python:['n = 17\nprint(n // 5, n % 5)','// rounds down to a whole quotient. A single / returns a floating-point result. The remainder operator is %.'],
 javascript:['const n = 17;\nconsole.log(Math.floor(n / 5), n % 5);','Ordinary division returns 3.4. Math.floor rounds down to 3. Use a positive team size to avoid dividing by zero.'],
 cpp:[cpp('int n = 17;\nstd::cout << n / 5 << " " << n % 5;'),'Integer division truncates toward zero. The % operator takes integer operands. Always check that a variable divisor is nonzero.'],
 c:[c('int n = 17;\nprintf("%d %d", n / 5, n % 5);'),'The first %d prints the quotient and the second prints the remainder. Division by zero is undefined in C.']
});

topic('branches','Conditions',
 'A branch chooses which instructions run. Check whether a score reaches the minimum mark. Test the exact boundary as well as marks above and below it.',
 'Pass','What would a score of 40 print if you changed >= to >?', 'Retry. A strict greater-than comparison excludes the boundary value.',{
 java:[java('int mark = 40;\nif (mark >= 40) {\n    System.out.println("Pass");\n} else {\n    System.out.println("Retry");\n}'),'The expression in parentheses must evaluate to a boolean. Braces group the instructions for each branch.'],
 python:['mark = 40\nif mark >= 40:\n    print("Pass")\nelse:\n    print("Retry")','Each branch ends its header with a colon. Indent all statements in the same block by the same amount.'],
 javascript:['const mark = 40;\nif (mark >= 40) {\n  console.log("Pass");\n} else {\n  console.log("Retry");\n}','The comparison is true, so only the first block runs. Use === to test strict equality when comparing two JavaScript values.'],
 cpp:[cpp('int mark = 40;\nif (mark >= 40) {\n    std::cout << "Pass";\n} else {\n    std::cout << "Retry";\n}'),'The condition is checked once. For a range, combine two comparisons with &&, for example mark >= 40 && mark <= 100.'],
 c:[c('int mark = 40;\nif (mark >= 40) {\n    printf("Pass");\n} else {\n    printf("Retry");\n}'),'A nonzero condition is true. Use == for an equality comparison. A single = assigns a value.']
});

topic('loops','Loops',
 'Repeat a calculation with a for loop. An accumulator holds the running total. Initialize it once before the loop, then add the numbers 1 through 4.',
 '10','Include the number 5. What is the new total?', '15. The fifth iteration adds 5 to the previous total of 10.',{
 java:[java('int sum = 0;\nfor (int i = 1; i <= 4; i++) {\n    sum += i;\n}\nSystem.out.println(sum);'),'The loop creates i once, checks the condition before each iteration and increments i after each pass. Change the upper bound to 5 to include it.'],
 python:['total = 0\nfor i in range(1, 5):\n    total += i\nprint(total)','range excludes its stop value. range(1, 5) yields 1, 2, 3 and 4. Move print inside the loop to inspect each running total.'],
 javascript:['let sum = 0;\nfor (let i = 1; i <= 4; i++) {\n  sum += i;\n}\nconsole.log(sum);','The loop counter i is local to the loop. sum is declared outside so its value remains available afterward.'],
 cpp:[cpp('int sum = 0;\nfor (int i = 1; i <= 4; ++i) {\n    sum += i;\n}\nstd::cout << sum;'),'++i advances the counter. A missing increment can keep the condition true forever. The loop ends when i reaches 5.'],
 c:[c('int sum = 0;\nfor (int i = 1; i <= 4; ++i) {\n    sum += i;\n}\nprintf("%d", sum);'),'Moving sum = 0 inside the loop would erase the earlier additions. Keep the accumulator outside the loop body.']
});

topic('collections','Arrays and lists',
 'Keep related values in order. Indexing starts at zero, so the second score is at index 1. Replace it with a corrected value.',
 '85','Which index holds 93?', 'Index 2. For a collection of three items the valid nonnegative indices are 0, 1 and 2.',{
 java:[java('int[] marks = {70, 80, 93};\nmarks[1] = 85;\nSystem.out.println(marks[1]);'),'An array has a fixed length. marks.length gives the number of elements. An index outside the array throws an exception.'],
 python:['marks = [70, 80, 93]\nmarks[1] = 85\nprint(marks[1])','A list can change size. Use append to add an item, len to count items and marks[-1] to read the last item of a nonempty list.'],
 javascript:['const marks = [70, 80, 93];\nmarks[1] = 85;\nconsole.log(marks[1]);','const keeps the same array reference while allowing changes to its contents. Use marks.length to count the entries.'],
 cpp:[cpp('std::vector<int> marks{70, 80, 93};\nmarks.at(1) = 85;\nstd::cout << marks.at(1);','#include <vector>\n'),'A vector can grow. at checks the index and throws if it is outside the vector. Use size() to find the current element count.'],
 c:[c('int marks[] = {70, 80, 93};\nmarks[1] = 85;\nprintf("%d", marks[1]);'),'C does not check the index for you. With the array in this scope, sizeof marks / sizeof marks[0] gives the number of elements.']
});

topic('strings','Strings',
 'A string represents text. Extract the first three letters of a campus code. Check its length before extracting a fixed number of characters.',
 'CSE','For the code ECE2027, which part would you extract?', 'ECE. Start at index zero and take the first three letters.',{
 java:[java('String code = "CSE2027";\nSystem.out.println(code.substring(0, 3));'),'substring includes index 0 and stops just before index 3. Java strings are immutable, so the original code remains unchanged.'],
 python:['code = "CSE2027"\nprint(code[:3])','A slice omits the ending position. Leaving the start blank begins at zero. A short string simply yields its available characters.'],
 javascript:['const code = "CSE2027";\nconsole.log(code.slice(0, 3));','slice returns a new string. The second argument is the end position, excluded from the result.'],
 cpp:[cpp('std::string code = "CSE2027";\nstd::cout << code.substr(0, 3);','#include <string>\n'),'substr takes a start position and a character count. Starting at index 3 with count 4 would return 2027.'],
 c:[c('char code[] = "CSE2027";\nprintf("%.3s", code);'),'A C string ends with a zero byte. The precision .3 limits this output to three bytes, which represent three letters in this ASCII example.']
});

topic('functions','Functions',
 'A function groups a calculation under a name. Parameters receive the inputs and return sends the result back to the caller. This function calculates a rectangle’s area.',
 '24','Call area with width 7 and height 5.', 'The result is 35. The arguments replace the parameter values for this call only.',{
 java:[java('System.out.println(area(6, 4));','static int area(int w, int h) {\n    return w * h;\n}'),'A Java method declares its return type before its name. static lets main call it without first creating a Main object.'],
 python:['def area(w, h):\n    return w * h\n\nprint(area(6, 4))','def creates the function. A function with no explicit return produces None. Printing inside the function alone would not return the area.'],
 javascript:['function area(w, h) {\n  return w * h;\n}\nconsole.log(area(6, 4));','The function body runs when called. Keep the expression on the same line as return to avoid automatic semicolon insertion.'],
 cpp:[cpp('std::cout << area(6, 4);','int area(int w, int h) {\n    return w * h;\n}\n'),'The parameters are passed by value here. The function definition appears before main so the compiler knows its signature at the call site.'],
 c:[c('printf("%d", area(6, 4));','int area(int w, int h) {\n    return w * h;\n}\n'),'The function returns an int. Both arguments are copied into local parameters, so changing w or h inside the function would not change the caller’s variables.']
});

topic('search','Linear search',
 'Scan a collection from the beginning until the target appears. Use −1 to represent a missing value. A worst-case search checks every element once, so the time cost is O(n).',
 '1','What happens if you search for 9 instead?', 'The result stays −1. None of the comparisons match.',{
 java:[java('int[] ids = {4, 7, 7};\nint found = -1;\nfor (int i = 0; i < ids.length; i++) {\n    if (ids[i] == 7) {\n        found = i;\n        break;\n    }\n}\nSystem.out.println(found);'),'break exits on the first match. Without it the second 7 would overwrite the index and the result would be 2.'],
 python:['ids = [4, 7, 7]\nfound = -1\nfor i, value in enumerate(ids):\n    if value == 7:\n        found = i\n        break\nprint(found)','enumerate supplies both the position and the item. break stops the loop at the first match. Check for −1 before using the result as an index.'],
 javascript:['const ids = [4, 7, 7];\nconst found = ids.indexOf(7);\nconsole.log(found);','indexOf uses strict equality and returns the first matching index. Searching for the string "7" would miss these numbers.'],
 cpp:[cpp('std::vector<int> ids{4, 7, 7};\nauto it = std::find(ids.begin(), ids.end(), 7);\nif (it == ids.end()) std::cout << -1;\nelse std::cout << it - ids.begin();','#include <vector>\n#include <algorithm>\n'),'find returns an iterator. If it equals end(), no element matched. Otherwise subtracting begin() gives the index in the vector.'],
 c:[c('int ids[] = {4, 7, 7};\nint found = -1;\nfor (int i = 0; i < 3; ++i) {\n    if (ids[i] == 7) {\n        found = i;\n        break;\n    }\n}\nprintf("%d", found);'),'The loop stops before index 3. break keeps only the first matching position when values repeat.']
});

topic('recursion','Recursion',
 'A recursive function solves a smaller version of its own problem. For a nonnegative integer n, factorial multiplies n by all positive integers below it. The base case stops the calls at zero.',
 '24','What does factorial of 0 return?', '1. The base case returns directly without calling the function again.',{
 java:[java('System.out.println(fact(4));','static int fact(int n) {\n    if (n == 0) return 1;\n    return n * fact(n - 1);\n}'),'The calls unwind as 4 × 3 × 2 × 1 × 1. Java int overflows beyond 12 factorial. Keep inputs small and reject negatives.'],
 python:['def fact(n):\n    if n == 0:\n        return 1\n    return n * fact(n - 1)\n\nprint(fact(4))','Each call waits for the next value before multiplying. Deep recursion hits a recursion limit. A loop is a better fit for large inputs.'],
 javascript:['function fact(n) {\n  if (n === 0) return 1;\n  return n * fact(n - 1);\n}\nconsole.log(fact(4));','Every call reduces n by one. Negative numbers would move away from zero and exhaust the call stack.'],
 cpp:[cpp('std::cout << fact(4);','int fact(int n) {\n    if (n == 0) return 1;\n    return n * fact(n - 1);\n}\n'),'Recursive calls use stack space. Keep the input small so the product fits in an int. Signed overflow is undefined.'],
 c:[c('printf("%d", fact(4));','int fact(int n) {\n    if (n == 0) return 1;\n    return n * fact(n - 1);\n}\n'),'Each call has its own n. The pending multiplications run on the way back. The product must stay within the signed integer range.']
});

function extra(lang:Language,slug:string,title:string,intro:string,code:string,output:string,explanation:string,question:string,answer:string){
  courses[lang].push({slug,title,intro,code,output,explanation,question,answer});
}
extra('java','objects','Classes and objects','A class describes the data and behavior of its instances. Give each student a name when the object is created.',
 java('Student a = new Student("Anu");\nSystem.out.println(a.name);','static class Student {\n    final String name;\n    Student(String name) {\n        this.name = name;\n    }\n}'),'Anu',
 'new runs the constructor. this.name refers to the object field, while name on the right is the parameter. final prevents reassignment.',
 'How would you create a second student?', 'Student b = new Student("Ravi"); creates a separate object with its own name.');
extra('java','list','ArrayList','Use a resizable list when the number of entries changes. The type inside angle brackets specifies what the list holds.',
 java('java.util.ArrayList<String> skills = new java.util.ArrayList<>();\nskills.add("Java");\nskills.add("SQL");\nSystem.out.println(skills.get(1));'),'SQL',
 'add appends an element. get reads by zero-based position. Use size() to check the number of elements before reading an index.',
 'How can you remove the first skill?', 'skills.remove(0); leaves SQL at position zero.');
extra('java','map','HashMap','Look up a score by student name instead of searching a list of positions.',
 java('java.util.HashMap<String, Integer> score = new java.util.HashMap<>();\nscore.put("Mira", 82);\nSystem.out.println(score.getOrDefault("Dev", 0));'),'0',
 'Keys are unique. getOrDefault returns the fallback when a key is absent without inserting a new entry.',
 'What if you call put for Mira a second time?', 'The new score replaces the old one. The number of keys stays the same.');
extra('java','exceptions','Handling exceptions','Converting user input may fail. Handle the specific exception and give the user a useful message.',
 java('try {\n    int age = Integer.parseInt("twenty");\n    System.out.println(age);\n} catch (NumberFormatException e) {\n    System.out.println("Use digits");\n}'),'Use digits',
 'parseInt throws before the first println runs. The matching catch block handles the failure.',
 'What prints when the input is "20"?','20. Parsing succeeds and the catch block is skipped.');

extra('python','dict','Dictionaries','Store key and value pairs. A dictionary can count how often each topic occurs without a separate search for every item.',
 'counts = {}\nfor topic in ["SQL", "Java", "SQL"]:\n    counts[topic] = counts.get(topic, 0) + 1\nprint(counts["SQL"])','2',
 'get returns zero for a missing key. The assignment then writes the incremented count back into the dictionary.',
 'How can you safely read the count of C?', 'Use counts.get("C", 0). Indexing a missing key directly raises KeyError.');
extra('python','sets','Sets and tuples','A tuple keeps a fixed sequence. A set keeps one copy of each distinct value and supports membership tests.',
 'codes = ("A", "B", "A")\nunique = set(codes)\nprint(len(unique), "B" in unique)','2 True',
 'The tuple contains three entries. Converting to a set removes the duplicate A. Do not rely on the order when printing a set.',
 'What happens if another B is added to the set?', 'The size stays at 2 because B already exists.');
extra('python','comprehensions','List comprehensions','Build a new list by transforming items that satisfy a condition.',
 'scores = [2, 3, 4, 5]\nsquares = [x * x for x in scores if x % 2 == 0]\nprint(squares)','[4, 16]',
 'Read the for clause first, then the filter. Only 2 and 4 reach the expression x * x. The original list stays intact.',
 'How do you keep only odd values?', 'Change the comparison to x % 2 != 0. The result becomes [9, 25].');
extra('python','classes','Classes and methods','Bundle data and related functions into an object. A method receives the instance as its first argument.',
 'class Student:\n    def __init__(self, name):\n        self.name = name\n\n    def greet(self):\n        return "Hi " + self.name\n\nprint(Student("Mira").greet())','Hi Mira',
 'Python calls __init__ when initializing the object. self.name persists on that instance and is available to greet.',
 'How do you greet another student?', 'Call Student("Dev").greet() and print the result.');

extra('javascript','objects','Objects','Group related values under named properties. Destructuring reads selected properties into local variables.',
 'const student = { name: "Mira", score: 88 };\nconst { name, score } = student;\nconsole.log(name + ": " + score);','Mira: 88',
 'The keys name and score match the object properties. A missing key produces undefined unless you provide a default.',
 'How do you read a missing city with a fallback?', 'Use const { city = "Pune" } = student;');
extra('javascript','arrays','Filter and map','Select items with filter, then transform them with map. Both operations produce new arrays.',
 'const scores = [30, 50, 70];\nconst passed = scores.filter(x => x >= 40);\nconsole.log(passed.map(x => x + 5).join(", "));','55, 75',
 'The arrow function is called once per item. filter keeps 50 and 70, map adds five to each, and join builds the displayed string.',
 'What if the filter uses x > 50?', 'Only 70 passes. The result is 75.');
extra('javascript','closure','Closures','A function can remember variables from the scope where it was created. Give each counter its own private total.',
 'function counter() {\n  let n = 0;\n  return () => ++n;\n}\nconst count = counter();\nconsole.log(count(), count());','1 2',
 'The returned function closes over n. Each call changes the same variable. Calling counter again creates a separate binding.',
 'What does a fresh counter return on its first call?', '1. The new binding starts at 0 and is incremented before being returned.');
extra('javascript','promises','Promises and async','A promise represents an eventual result. An async function can await that result while other code continues.',
 'async function load() {\n  const value = await Promise.resolve(42);\n  console.log(value);\n}\nload();\nconsole.log("Start");','Start\n42',
 'Even an already fulfilled promise resumes the awaiting function later. The synchronous log runs first. Use try and catch around await when rejection is possible.',
 'Which line runs first if the await is removed and value is assigned 42 directly?', 'The value 42 prints before Start because the function no longer pauses.');

extra('cpp','references','References','A reference is another name for an existing object. Pass a reference when the function should change the caller’s variable.',
 cpp('int score = 4;\naward(score);\nstd::cout << score;','void award(int& points) {\n    points += 2;\n}\n'),'6',
 'The & in the parameter declaration makes points an alias for score. With a value parameter, the update would affect only a copy.',
 'What would print if you removed the &?', '4. The original variable would be unchanged.');
extra('cpp','sort','Sorting with the STL','Use the standard sorting algorithm to arrange a vector in ascending order.',
 cpp('std::vector<int> a{7, 2, 5};\nstd::sort(a.begin(), a.end());\nstd::cout << a.front();','#include <algorithm>\n#include <vector>\n'),'2',
 'sort rearranges the range in place. end() points one position past the final element. Call front only on a nonempty vector.',
 'How do you read the largest value after sorting?', 'a.back() returns 7.');
extra('cpp','map','Maps','An ordered map stores one value for each key. Count the number of appearances of each letter.',
 cpp('std::map<char, int> freq;\nfor (char ch : std::string("level")) {\n    ++freq[ch];\n}\nstd::cout << freq[\'e\'];','#include <map>\n#include <string>\n'),'2',
 'For a missing key, operator[] inserts an integer initialized to zero. The increment then records the occurrence.',
 'How many distinct keys exist?', 'Three. The keys are l, e and v. Use freq.size() to check.');
extra('cpp','classes','Classes','Put a rule and its associated data in one type. A public method can read private data without exposing it for modification.',
 cpp('Result r(72);\nstd::cout << r.grade();','class Result {\n    int score;\npublic:\n    Result(int n) : score(n) {}\n    char grade() const {\n        return score >= 70 ? \'A\' : \'B\';\n    }\n};\n'),'A',
 'The constructor initializes score. The const after grade says that calling it will not modify ordinary instance fields.',
 'What does Result(69).grade() return?', 'B, because 69 falls below the cutoff.');

extra('c','pointers','Pointers','A pointer holds an address. Use & to take the address of a variable and * to access the value at a valid address.',
 c('int score = 7;\nint *p = &score;\n*p += 3;\nprintf("%d", score);'),'10',
 'p points to score. Writing through *p changes score itself. Never dereference an uninitialized pointer or a null pointer.',
 'What does *p read after setting score = 12?', '12. The address stayed the same while the stored value changed.');
extra('c','structs','Structures','A struct groups fields that may have different types. Use a dot to access a member of a structure value.',
 c('struct Student s = {"Mira", 82};\nprintf("%s %d", s.name, s.score);','struct Student {\n    char name[20];\n    int score;\n};\n'),'Mira 82',
 'The initializer follows the field order. The name array includes space for the terminating zero byte.',
 'How do you add two marks?', 'Use s.score += 2; before printf. The score becomes 84.');
extra('c','length','String length','A character buffer can have more space than the text it contains. Compare the number of text bytes with the buffer size.',
 c('char code[12] = "CS";\nprintf("%zu %zu", strlen(code), sizeof code);','#include <string.h>\n'),'2 12',
 'strlen counts bytes before the first zero byte. sizeof counts the whole array in this scope. Both results have type size_t.',
 'How many ordinary ASCII letters fit while leaving a terminator?', 'Eleven. One byte must remain for the terminating zero.');
extra('c','memory','Dynamic memory','Allocate storage at runtime and release it when you finish. Always check whether allocation succeeded before using the result.',
 c('int *a = calloc(3, sizeof *a);\nif (a == NULL) return 1;\na[2] = 9;\nprintf("%d %d", a[0], a[2]);\nfree(a);','#include <stdlib.h>\n'),'0 9',
 'calloc zeroes the storage for three integers. free ends the allocation. Do not read through a after freeing it.',
 'What is the last valid index before free?', '2. The allocation contains exactly three elements.');
export default courses;
