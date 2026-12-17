INSERT INTO app_v2.problems(id,title,difficulty,topic,statement,input_format,output_format,constraints_text) VALUES
('10000000-0000-0000-0000-000000000001','Sum two integers','Easy','Math','Read two integers and print their sum.','Two space-separated integers a and b.','Print a + b.','-1000000 <= a, b <= 1000000'),
('10000000-0000-0000-0000-000000000002','Even or odd','Easy','Math','Determine whether an integer is even or odd.','One integer n.','Print even or odd in lowercase.','-1000000 <= n <= 1000000'),
('10000000-0000-0000-0000-000000000003','Signal balance','Easy','Arrays','Print the number of positive values minus the number of negative values. Ignore zeros.','Count n followed by n integers.','One integer.','1 <= n <= 1000'),
('10000000-0000-0000-0000-000000000004','Longest quiet spell','Medium','Arrays','Given n sensor readings, find the longest consecutive sequence of zeros.','Count n followed by n integers.','Length of the longest sequence of zeros.','1 <= n <= 10000'),
('10000000-0000-0000-0000-000000000005','Campus initials','Easy','Strings','Read a line of space-separated names. Print the uppercase initials with no spaces.','A line of names.','Uppercase initials.','1 <= number of names <= 20');
INSERT INTO app_v2.test_cases(problem_id,stdin,expected,hidden) VALUES
('10000000-0000-0000-0000-000000000001','3 5','8',false),('10000000-0000-0000-0000-000000000001','-7 2','-5',true),('10000000-0000-0000-0000-000000000001','0 0','0',true),
('10000000-0000-0000-0000-000000000002','4','even',false),('10000000-0000-0000-0000-000000000002','-3','odd',true),
('10000000-0000-0000-0000-000000000003','5 2 -3 0 8 -1','0',false),('10000000-0000-0000-0000-000000000003','3 -5 -2 1','-1',true),
('10000000-0000-0000-0000-000000000004','7 0 0 1 0 0 0 2','3',false),('10000000-0000-0000-0000-000000000004','4 1 2 3 4','0',true),
('10000000-0000-0000-0000-000000000005','Ratikant Patil','RP',false),('10000000-0000-0000-0000-000000000005','Ada Lovelace','AL',true);
