#show s_mod/1.

selected_weight(D, Asig, W) :- s(_, _, Asig), importancia(_, D), weight(D, Asig, W).
#show selected_weight/3.

% #show dependencia(Subject2, Subject1) : s(curso2, Subject2), dependencia(Subject2, Subject1).
#show s(curso2, Subject) : s(curso2, Subject).
