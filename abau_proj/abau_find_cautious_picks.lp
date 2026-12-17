% Intended to be used with --enum-mode=cautious
% Given a set of fixed 2nd course subjects, this will find which other 1st course
% subjects are mandatory to pick.

#include "asp_data/database.lp".
#include "base_encoding.lp".  

% Needs some second course subjects to work with
% Example:
% :- not s(curso2, "Matemáticas II").
% :- not s(curso2, "Ciencias Xerais").
% :- not s(curso2, "Física").
% :- not s(curso2, "Fundamentos Artísticos").

mandatory_pick(Curso, Asig) :- s(Curso, Asig).
#show mandatory_pick/2.
